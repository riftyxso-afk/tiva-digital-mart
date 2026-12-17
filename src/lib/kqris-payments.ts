import { isUuid, queryOne, toNullableIsoString, withTransaction } from "@/lib/db";
import {
  buildKqrisCallbackUrl,
  checkKqrisPayment,
  createKqrisTransaction,
  getKqrisConfig,
  KqrisError,
  resolveKqrisUrl,
} from "@/lib/kqris";
import { markOrderPaidAndFulfill } from "@/lib/order-fulfillment";
import { paymentConfig } from "@/lib/payment-config";
import { getSiteSettings } from "@/lib/settings";

export const KQRIS_ACTOR_ID = "kqris";

/** What the payment page may show. Nothing here is secret: it is the QR the buyer scans. */
export type KqrisPaymentView = {
  token: string;
  amount: number;
  requested_amount: number;
  unique_code: number;
  qris_url: string | null;
  qris_string: string | null;
  payment_link: string | null;
  expires_at: string | null;
  status: "pending" | "paid" | "expired";
};

type KqrisRow = {
  id: string;
  order_id: string;
  attempt: number;
  token: string;
  requested_amount: number;
  unique_code: number;
  amount: number;
  qris_string: string | null;
  qris_url: string | null;
  payment_link: string | null;
  expires_at: Date | string | null;
  status: "pending" | "paid" | "expired";
};

function isExpired(row: Pick<KqrisRow, "expires_at">): boolean {
  if (!row.expires_at) return false;
  return new Date(row.expires_at).getTime() <= Date.now();
}

function toView(row: KqrisRow): KqrisPaymentView {
  const status = row.status === "pending" && isExpired(row) ? "expired" : row.status;
  return {
    token: row.token,
    amount: Number(row.amount),
    requested_amount: Number(row.requested_amount),
    unique_code: Number(row.unique_code),
    qris_url: row.qris_url,
    qris_string: row.qris_string,
    payment_link: row.payment_link,
    expires_at: toNullableIsoString(row.expires_at),
    status,
  };
}

export async function isKqrisEnabled(): Promise<boolean> {
  return Boolean(await getKqrisConfig());
}

export async function getLatestKqrisPayment(orderId: string): Promise<KqrisPaymentView | null> {
  if (!isUuid(orderId)) return null;
  const row = await queryOne<KqrisRow>(
    `select * from kqris_transactions where order_id = $1 order by attempt desc limit 1`,
    [orderId],
  );
  return row ? toView(row) : null;
}

export type EnsureKqrisResult =
  | { ok: true; payment: KqrisPaymentView; created: boolean }
  | { ok: false; error: string; status: number };

/**
 * Returns the order's active dynamic QRIS, creating a new one only when there is none or the last one
 * expired. The order row is locked while creating, so concurrent calls never pay the Rp 100 fee twice.
 */
export async function ensureKqrisPayment(orderId: string): Promise<EnsureKqrisResult> {
  if (!isUuid(orderId)) return { ok: false, error: "Order tidak ditemukan.", status: 404 };

  const config = await getKqrisConfig();
  if (!config) return { ok: false, error: "QRIS otomatis belum diaktifkan.", status: 503 };

  const settings = await getSiteSettings().catch(() => null);
  const callbackUrl = buildKqrisCallbackUrl(settings?.siteUrl || paymentConfig.siteUrl);

  try {
    return await withTransaction(async (client) => {
      const orderRes = await client.query<{
        id: string;
        order_number: string;
        total: number;
        payment_method: string;
        payment_status: string;
        order_status: string;
      }>(
        `select id, order_number, total, payment_method, payment_status, order_status
         from orders where id = $1 for update`,
        [orderId],
      );
      const order = orderRes.rows[0];
      if (!order) return { ok: false as const, error: "Order tidak ditemukan.", status: 404 };
      if (order.payment_method !== "qris") {
        return { ok: false as const, error: "Order ini tidak memakai metode QRIS.", status: 400 };
      }
      if (order.payment_status === "paid") {
        return { ok: false as const, error: "Order ini sudah lunas.", status: 409 };
      }
      if (["cancelled", "payment_rejected"].includes(order.order_status)) {
        return { ok: false as const, error: "Order ini sudah dibatalkan.", status: 409 };
      }

      const latestRes = await client.query<KqrisRow>(
        `select * from kqris_transactions where order_id = $1 order by attempt desc limit 1`,
        [orderId],
      );
      const latest = latestRes.rows[0];
      if (latest && latest.status === "pending" && !isExpired(latest)) {
        return { ok: true as const, payment: toView(latest), created: false };
      }
      if (latest?.status === "paid") {
        return { ok: true as const, payment: toView(latest), created: false };
      }
      if (latest && latest.status === "pending") {
        await client.query(`update kqris_transactions set status = 'expired' where id = $1`, [latest.id]);
      }

      const attempt = (latest?.attempt ?? 0) + 1;
      if (attempt > 20) {
        return {
          ok: false as const,
          error: "Batas pembuatan QRIS untuk order ini tercapai. Hubungi admin.",
          status: 429,
        };
      }

      const tx = await createKqrisTransaction(config, {
        amount: Number(order.total),
        description: `Order #${order.order_number}`,
        callbackUrl,
        idempotencyKey: `crestt-${order.id}-${attempt}`,
      });

      const expiresAt =
        tx.expires_at ??
        (tx.expires_in_seconds ? new Date(Date.now() + tx.expires_in_seconds * 1000).toISOString() : null);

      const inserted = await client.query<KqrisRow>(
        `insert into kqris_transactions (
           order_id, attempt, token, kqris_id, requested_amount, unique_code, amount,
           qris_string, qris_url, payment_link, provider_selector, expires_at
         ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         on conflict (token) do update set expires_at = excluded.expires_at
         returning *`,
        [
          order.id,
          attempt,
          tx.token,
          tx.id ?? null,
          Number(tx.requested_amount ?? order.total),
          Number(tx.unique_code ?? 0),
          Number(tx.amount),
          tx.qris_string ?? null,
          resolveKqrisUrl(config.baseUrl, tx.qris_url ?? (tx.payment_type === "qris" ? `/qr/${tx.token}` : null)),
          tx.payment_link ?? null,
          tx.provider_selector ?? null,
          expiresAt,
        ],
      );

      return { ok: true as const, payment: toView(inserted.rows[0]), created: true };
    });
  } catch (error) {
    if (error instanceof KqrisError) {
      console.error("[kqris] create transaction failed:", error.status, error.message);
      return { ok: false, error: error.message, status: error.status >= 500 ? 502 : error.status };
    }
    throw error;
  }
}

export type KqrisPaidResult =
  | { ok: true; orderId: string; alreadyPaid: boolean }
  | { ok: false; reason: "unknown_token" | "amount_mismatch" | "order_not_found" | "order_cancelled" };

/** Called once KQRIS confirms a payment (webhook or status check). Idempotent. */
export async function applyKqrisPaid(input: {
  token: string;
  totalAmount: number;
  issuer?: string | null;
  transactionId?: string | null;
  paidAt?: string | null;
}): Promise<KqrisPaidResult> {
  const row = await queryOne<KqrisRow & { order_total: number }>(
    `select kt.*, o.total as order_total
     from kqris_transactions kt
     join orders o on o.id = kt.order_id
     where kt.token = $1
     limit 1`,
    [input.token],
  );
  if (!row) return { ok: false, reason: "unknown_token" };

  // The buyer must have paid the exact QRIS amount (order total + unique code), never less.
  const paid = Math.round(Number(input.totalAmount));
  if (!Number.isFinite(paid) || paid < Number(row.amount) || paid < Number(row.order_total)) {
    console.error("[kqris] amount mismatch for order", row.order_id, { paid, expected: Number(row.amount) });
    return { ok: false, reason: "amount_mismatch" };
  }

  const paidAt = input.paidAt && !Number.isNaN(Date.parse(input.paidAt)) ? input.paidAt : null;
  await queryOne(
    `update kqris_transactions
     set status = 'paid',
         paid_at = coalesce(paid_at, $2::timestamptz, now()),
         issuer = coalesce($3, issuer),
         provider_transaction_id = coalesce($4, provider_transaction_id)
     where id = $1`,
    [row.id, paidAt, input.issuer ?? null, input.transactionId ?? null],
  );

  const result = await markOrderPaidAndFulfill({ orderId: row.order_id, actorId: KQRIS_ACTOR_ID });
  if (!result.ok) {
    return { ok: false, reason: result.reason === "cancelled" ? "order_cancelled" : "order_not_found" };
  }
  return { ok: true, orderId: row.order_id, alreadyPaid: result.alreadyPaid };
}

export type KqrisSyncResult = { status: "paid" | "pending" | "expired" | "none"; payment: KqrisPaymentView | null };

/** Polls KQRIS for the order's latest QRIS. Fallback for when the webhook is late or not configured. */
export async function syncKqrisPayment(orderId: string): Promise<KqrisSyncResult> {
  const config = await getKqrisConfig();
  const row = isUuid(orderId)
    ? await queryOne<KqrisRow>(
        `select * from kqris_transactions where order_id = $1 order by attempt desc limit 1`,
        [orderId],
      )
    : null;
  if (!row) return { status: "none", payment: null };
  if (row.status === "paid") {
    // QRIS already confirmed; re-run fulfillment in case an earlier attempt failed half-way (idempotent).
    await applyKqrisPaid({ token: row.token, totalAmount: Number(row.amount) }).catch((error) =>
      console.error("[kqris] re-apply paid failed:", error instanceof Error ? error.message : error),
    );
    return { status: "paid", payment: toView(row) };
  }
  if (!config) return { status: toView(row).status, payment: toView(row) };

  try {
    const check = await checkKqrisPayment(config, row.token);
    if (check.paid || check.status === "success") {
      const tx = (check.transaction ?? {}) as Record<string, unknown>;
      const result = await applyKqrisPaid({
        token: row.token,
        totalAmount: Number(row.amount),
        issuer: typeof tx.issuer === "string" ? tx.issuer : null,
        transactionId: typeof tx.transaction_id === "string" ? tx.transaction_id : null,
      });
      if (result.ok) return { status: "paid", payment: { ...toView(row), status: "paid" } };
    } else if (check.status === "expired") {
      await queryOne(`update kqris_transactions set status = 'expired' where id = $1 and status = 'pending'`, [
        row.id,
      ]);
      return { status: "expired", payment: { ...toView(row), status: "expired" } };
    }
  } catch (error) {
    console.error("[kqris] payment check failed:", error instanceof Error ? error.message : error);
  }

  const view = toView(row);
  return { status: view.status, payment: view };
}
