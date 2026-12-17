import { isUuid, toIsoString, withTransaction } from "@/lib/db";
import { notifyOrderTelegram } from "@/lib/order-notifications";
import { createRedeemTokenForOrder } from "@/lib/redeem";
import type { OrderDelivery, RedeemToken } from "@/types/store";

// Shared by the admin "approve payment" action and automatic gateways (KQRIS webhook / status check).
// Not a server-action module on purpose: callers are responsible for authorization.

export function mapDeliveryRow(row: Record<string, unknown>): OrderDelivery {
  return {
    id: String(row.id),
    order_id: String(row.order_id),
    product_id: row.product_id ? String(row.product_id) : null,
    product_name: String(row.product_name),
    delivery_type: (row.delivery_type as OrderDelivery["delivery_type"]) ?? "account",
    account_email: row.account_email ? String(row.account_email) : null,
    account_password: row.account_password ? String(row.account_password) : null,
    two_factor_secret: row.two_factor_secret ? String(row.two_factor_secret) : null,
    extra_note: row.extra_note ? String(row.extra_note) : null,
    txt_file_name: row.txt_file_name ? String(row.txt_file_name) : null,
    txt_file_content: row.txt_file_content ? String(row.txt_file_content) : null,
    delivered_by: row.delivered_by ? String(row.delivered_by) : null,
    delivered_at: toIsoString(row.delivered_at),
  };
}

/** Assigns available inventory (or the product's .txt file) to a paid order. Idempotent. */
export async function assignInventoryForOrder(orderId: string, actorId: string): Promise<OrderDelivery[]> {
  if (!isUuid(orderId)) return [];

  return withTransaction(async (client) => {
    const orderCheck = await client.query<{ payment_status: string; order_status: string }>(
      `select payment_status, order_status from orders where id = $1 for update`,
      [orderId],
    );
    const ord = orderCheck.rows[0];
    if (!ord || ord.payment_status !== "paid") {
      return [];
    }

    const existingRes = await client.query<{ cnt: string }>(
      `select count(*)::text as cnt from order_deliveries where order_id = $1`,
      [orderId],
    );
    if (Number(existingRes.rows[0]?.cnt ?? 0) > 0) {
      const current = await client.query<Record<string, unknown>>(
        `select * from order_deliveries where order_id = $1 order by delivered_at asc`,
        [orderId],
      );
      return current.rows.map(mapDeliveryRow);
    }

    const itemsRes = await client.query<{
      product_id: string | null;
      product_name: string;
      quantity: number;
      delivery_file_name: string | null;
      delivery_file_content: string | null;
      digital_delivery_note: string | null;
    }>(
      `select
         oi.product_id,
         oi.product_name,
         oi.quantity,
         p.delivery_file_name,
         p.delivery_file_content,
         p.digital_delivery_note
       from order_items oi
       left join products p on p.id = oi.product_id
       where oi.order_id = $1`,
      [orderId],
    );

    const created: OrderDelivery[] = [];

    for (const item of itemsRes.rows) {
      if (!item.product_id) continue;

      const stockRes = await client.query<Record<string, unknown>>(
        `select * from product_inventory_items
         where product_id = $1 and status = 'available'
         order by created_at asc
         limit $2
         for update skip locked`,
        [item.product_id, Math.max(1, Number(item.quantity || 1))],
      );

      if (stockRes.rows.length > 0) {
        for (const acc of stockRes.rows) {
          await client.query(
            `update product_inventory_items
             set status = 'assigned', order_id = $1, assigned_at = now()
             where id = $2`,
            [orderId, acc.id],
          );
          const delivRes = await client.query<Record<string, unknown>>(
            `insert into order_deliveries (
               order_id, product_id, product_name, delivery_type,
               account_email, account_password, two_factor_secret, extra_note, delivered_by
             ) values ($1, $2, $3, 'account', $4, $5, $6, $7, $8)
             returning *`,
            [
              orderId,
              item.product_id,
              item.product_name,
              acc.account_email,
              acc.account_password,
              acc.two_factor_secret ?? null,
              acc.extra_note ?? item.digital_delivery_note ?? null,
              actorId,
            ],
          );
          if (delivRes.rows[0]) created.push(mapDeliveryRow(delivRes.rows[0]));
        }

        const countRes = await client.query<{ cnt: string }>(
          `select count(*)::text as cnt from product_inventory_items where product_id = $1 and status = 'available'`,
          [item.product_id],
        );
        await client.query(`update products set stock = $1 where id = $2`, [
          Number(countRes.rows[0]?.cnt ?? 0),
          item.product_id,
        ]);
      } else if (item.delivery_file_content) {
        const delivRes = await client.query<Record<string, unknown>>(
          `insert into order_deliveries (
             order_id, product_id, product_name, delivery_type,
             extra_note, txt_file_name, txt_file_content, delivered_by
           ) values ($1, $2, $3, 'txt_file', $4, $5, $6, $7)
           returning *`,
          [
            orderId,
            item.product_id,
            item.product_name,
            item.digital_delivery_note ?? null,
            item.delivery_file_name || `${item.product_name}.txt`,
            item.delivery_file_content,
            actorId,
          ],
        );
        if (delivRes.rows[0]) created.push(mapDeliveryRow(delivRes.rows[0]));
      }
    }

    return created;
  });
}

export type FulfillResult =
  | { ok: true; alreadyPaid: boolean; token: RedeemToken; deliveries: OrderDelivery[] }
  | { ok: false; reason: "not_found" | "cancelled" };

/**
 * Marks an order paid + approved, updates the CRM customer once, then issues the redeem token and
 * assigns inventory. Safe to call repeatedly (webhook retries, polling, admin double-click).
 * `allowCancelled` is for an admin overriding a cancelled order; gateways leave it false.
 */
export async function markOrderPaidAndFulfill(input: {
  orderId: string;
  actorId: string;
  allowCancelled?: boolean;
}): Promise<FulfillResult> {
  const { orderId, actorId } = input;
  if (!isUuid(orderId)) return { ok: false, reason: "not_found" };

  const transition = await withTransaction(async (client) => {
    const res = await client.query<{
      id: string;
      customer_phone: string;
      total: number;
      payment_status: string;
      order_status: string;
    }>(
      `select id, customer_phone, total, payment_status, order_status from orders where id = $1 for update`,
      [orderId],
    );
    const order = res.rows[0];
    if (!order) return { ok: false as const, reason: "not_found" as const };
    if (order.order_status === "cancelled" && !input.allowCancelled) {
      return { ok: false as const, reason: "cancelled" as const };
    }

    const alreadyPaid = order.payment_status === "paid";
    const alreadyApproved = alreadyPaid && ["approved", "completed", "shipped"].includes(order.order_status);

    if (!alreadyApproved) {
      await client.query(
        `update orders
         set payment_status = 'paid',
             order_status = 'approved',
             approved_by = coalesce(approved_by, $1),
             approved_at = coalesce(approved_at, now()),
             paid_at = coalesce(paid_at, now())
         where id = $2`,
        [actorId, orderId],
      );
    }

    if (!alreadyPaid) {
      await client.query(
        `update crm_customers
         set total_spent = total_spent + $1,
             segment = case
               when total_spent + $1 >= 500000 or total_orders >= 4 then 'vip'
               when total_orders >= 2 then 'repeat'
               else segment
             end
         where phone = $2`,
        [Number(order.total), order.customer_phone],
      );
    }

    return { ok: true as const, alreadyPaid };
  });

  if (!transition.ok) return transition;
  if (!transition.alreadyPaid) {
    notifyOrderTelegram(orderId, "paid", actorId === "kqris" ? "terverifikasi otomatis" : "disetujui admin");
  }

  const [token, deliveries] = await Promise.all([
    createRedeemTokenForOrder(orderId),
    assignInventoryForOrder(orderId, actorId),
  ]);

  return {
    ok: true,
    alreadyPaid: transition.alreadyPaid,
    token: {
      id: token.id,
      token: token.token,
      order_id: token.order_id,
      product_id: token.product_id,
      status: token.status,
      is_used: token.is_used,
      used_at: token.used_at,
      expires_at: token.expires_at,
      created_at: token.created_at,
    },
    deliveries,
  };
}
