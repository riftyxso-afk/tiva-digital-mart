import { revalidatePath } from "next/cache";
import { isUuid, query, withTransaction } from "@/lib/db";
import { parseAccountLines } from "@/lib/delivery-parser";

// Order admin operations shared by the admin pages and the Telegram admin bot.
// Callers are responsible for checking that the actor is an admin.

export const ORDER_STATUSES = [
  "pending",
  "waiting_payment",
  "waiting_verification",
  "approved",
  "payment_rejected",
  "processing",
  "shipped",
  "completed",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export function revalidateOrderPaths(orderId?: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/crm");
  if (orderId) revalidatePath(`/order/${orderId}`);
}

/**
 * Deletes orders (items, tokens, deliveries and QRIS payments cascade) and resyncs the CRM rows of the
 * affected buyers from the orders that remain. A buyer left with no orders is removed from the CRM.
 * Inventory accounts already handed out stay marked as assigned so they are never sold twice.
 */
export async function deleteOrders(orderIds: string[]) {
  const ids = Array.from(new Set((orderIds ?? []).filter((id) => isUuid(id)))).slice(0, 100);
  if (!ids.length) return { deleted: 0, crmUpdated: 0, crmRemoved: 0 };

  const result = await withTransaction(async (client) => {
    const removed = await client.query<{ customer_phone: string }>(
      `delete from orders where id = any($1::uuid[]) returning customer_phone`,
      [ids],
    );
    const phones = Array.from(new Set(removed.rows.map((r) => r.customer_phone).filter(Boolean)));
    if (!phones.length) return { deleted: removed.rowCount ?? 0, crmUpdated: 0, crmRemoved: 0 };

    const updated = await client.query(
      `with stats as (
         select c.id,
                count(o.id)::int as orders,
                coalesce(sum(o.total) filter (where o.payment_status = 'paid'), 0)::int as spent,
                max(o.created_at) as last_at
         from crm_customers c
         left join orders o on o.customer_phone = c.phone
         where c.phone = any($1::text[])
         group by c.id
       )
       update crm_customers c
       set total_orders = s.orders,
           total_spent = s.spent,
           last_order_at = s.last_at,
           segment = case
             when s.spent >= 500000 or s.orders >= 4 then 'vip'
             when s.orders >= 2 then 'repeat'
             else c.segment
           end,
           updated_at = now()
       from stats s
       where c.id = s.id and s.orders > 0`,
      [phones],
    );
    const crmRemoved = await client.query(
      `delete from crm_customers c
       where c.phone = any($1::text[])
         and not exists (select 1 from orders o where o.customer_phone = c.phone)`,
      [phones],
    );
    return {
      deleted: removed.rowCount ?? 0,
      crmUpdated: updated.rowCount ?? 0,
      crmRemoved: crmRemoved.rowCount ?? 0,
    };
  });

  revalidateOrderPaths();
  return result;
}

/**
 * Saves a delivery from pasted text. Lines like email|password|2fa|note become separate account
 * deliveries; anything else is stored as one text delivery the buyer can read on the order page.
 */
export async function saveTextDelivery(input: {
  orderId: string;
  text: string;
  actorId: string;
}): Promise<{ ok: true; accounts: number; asText: boolean } | { ok: false; error: string }> {
  const text = input.text.replace(/\r\n/g, "\n").trim();
  if (!isUuid(input.orderId)) return { ok: false, error: "ID order tidak valid." };
  if (!text) return { ok: false, error: "Isi pengiriman masih kosong." };
  if (text.length > 20000) return { ok: false, error: "Isi pengiriman terlalu panjang (maks 20.000 karakter)." };

  const order = await query<{ product_name: string }>(
    `select coalesce((select product_name from order_items where order_id = o.id order by created_at limit 1), 'Produk Digital') as product_name
     from orders o where o.id = $1`,
    [input.orderId],
  );
  if (!order[0]) return { ok: false, error: "Order tidak ditemukan." };
  const productName = order[0].product_name;

  // Only treat the text as accounts when every entry looks like a login: an email, or any user in the
  // pipe format (user|pass). Otherwise "Link aktivasi: https://..." would be split into a fake email and password.
  const candidates = parseAccountLines(text);
  const parsed = candidates.every(
    (item) =>
      /^[^\s|;]+$/.test(item.account_email) &&
      Boolean(item.account_password) &&
      !/^\/\//.test(item.account_password) &&
      (item.account_email.includes("@") || item.raw_line.includes("|")),
  )
    ? candidates
    : [];
  await withTransaction(async (client) => {
    if (parsed.length) {
      for (const item of parsed) {
        await client.query(
          `insert into order_deliveries (
             order_id, product_name, delivery_type, account_email, account_password,
             two_factor_secret, extra_note, delivered_by
           ) values ($1, $2, 'account', $3, $4, $5, $6, $7)`,
          [
            input.orderId,
            productName,
            item.account_email,
            item.account_password,
            item.two_factor_secret,
            item.extra_note,
            input.actorId,
          ],
        );
      }
      return;
    }
    await client.query(
      `insert into order_deliveries (
         order_id, product_name, delivery_type, txt_file_name, txt_file_content, delivered_by
       ) values ($1, $2, 'txt_file', 'pengiriman.txt', $3, $4)`,
      [input.orderId, productName, text, input.actorId],
    );
  });

  revalidateOrderPaths(input.orderId);
  return { ok: true, accounts: parsed.length, asText: parsed.length === 0 };
}

export async function setOrderStatus(orderId: string, status: OrderStatus) {
  if (!isUuid(orderId) || !ORDER_STATUSES.includes(status)) return false;
  const rows = await query(`update orders set order_status = $1 where id = $2 returning id`, [status, orderId]);
  revalidateOrderPaths(orderId);
  return rows.length > 0;
}

export async function rejectOrderPayment(orderId: string) {
  if (!isUuid(orderId)) return false;
  const rows = await query(
    `update orders set payment_status = 'rejected', order_status = 'payment_rejected' where id = $1 returning id`,
    [orderId],
  );
  revalidateOrderPaths(orderId);
  return rows.length > 0;
}
