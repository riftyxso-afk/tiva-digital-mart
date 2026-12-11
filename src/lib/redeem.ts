import { randomBytes } from "crypto";
import { queryOne, toIsoString, toNullableIsoString } from "@/lib/db";

type TokenRow = {
  id: string;
  token: string;
  order_id: string;
  product_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  status: "active" | "used" | "expired" | "cancelled";
  is_used: boolean;
  used_at: string | null;
  expires_at: string | null;
  created_at: string;
  orders?: { order_number: string } | null;
};

function mapToken(row: Record<string, unknown>): TokenRow {
  return {
    id: String(row.id),
    token: String(row.token),
    order_id: String(row.order_id),
    product_id: row.product_id ? String(row.product_id) : null,
    customer_name: row.customer_name ? String(row.customer_name) : null,
    customer_phone: row.customer_phone ? String(row.customer_phone) : null,
    customer_email: row.customer_email ? String(row.customer_email) : null,
    status: (row.status as TokenRow["status"]) ?? "active",
    is_used: Boolean(row.is_used),
    used_at: toNullableIsoString(row.used_at),
    expires_at: toNullableIsoString(row.expires_at),
    created_at: toIsoString(row.created_at),
    orders: row.order_number ? { order_number: String(row.order_number) } : null,
  };
}

export function generateRedeemToken() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(8);
  const chars = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
  return `CRESTT-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

export async function createRedeemTokenForOrder(orderId: string): Promise<TokenRow> {
  const existing = await queryOne<Record<string, unknown>>(
    `select * from redeem_tokens where order_id = $1 limit 1`,
    [orderId],
  );
  if (existing) return mapToken(existing);

  const order = await queryOne<{
    id: string;
    customer_name: string;
    customer_phone: string;
    customer_email: string | null;
    first_product_id: string | null;
  }>(
    `select
       o.id,
       o.customer_name,
       o.customer_phone,
       o.customer_email,
       (select oi.product_id from order_items oi where oi.order_id = o.id order by oi.created_at asc limit 1) as first_product_id
     from orders o
     where o.id = $1
     limit 1`,
    [orderId],
  );

  if (!order) {
    throw new Error("Order tidak ditemukan.");
  }

  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

  for (let attempt = 0; attempt < 5; attempt++) {
    const token = generateRedeemToken();
    try {
      const inserted = await queryOne<Record<string, unknown>>(
        `insert into redeem_tokens (
           token, order_id, product_id, customer_name, customer_phone, customer_email, expires_at
         ) values ($1, $2, $3, $4, $5, $6, $7)
         returning *`,
        [
          token,
          order.id,
          order.first_product_id,
          order.customer_name,
          order.customer_phone,
          order.customer_email,
          expiresAt,
        ],
      );
      if (inserted) return mapToken(inserted);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.toLowerCase().includes("duplicate")) {
        throw new Error(message || "Gagal membuat token.");
      }
    }
  }

  throw new Error("Gagal membuat token unik.");
}

export async function validateRedeemToken(token: string) {
  const normalized = token.trim().toUpperCase();
  const data = await queryOne<Record<string, unknown>>(
    `select rt.*, o.order_number, o.payment_status, o.order_status
     from redeem_tokens rt
     join orders o on o.id = rt.order_id
     where rt.token = $1
     limit 1`,
    [normalized],
  );

  if (!data) return { ok: false as const, error: "Token tidak valid" };

  if (
    data.payment_status !== "paid" ||
    !["approved", "completed"].includes(String(data.order_status ?? ""))
  ) {
    return {
      ok: false as const,
      error: "Pembayaran pesanan untuk token ini belum terverifikasi lunas.",
    };
  }

  const row = mapToken(data);
  if (row.expires_at && new Date(row.expires_at) < new Date()) {
    await queryOne(`update redeem_tokens set status = 'expired' where id = $1`, [row.id]);
    return { ok: false as const, error: "Token kadaluarsa" };
  }
  if (row.is_used || row.status === "used") {
    return { ok: false as const, error: "Token sudah digunakan" };
  }
  if (row.status !== "active") {
    return { ok: false as const, error: "Token tidak aktif" };
  }

  return { ok: true as const, token: row };
}

export async function claimTokenAtomically(tokenId: string): Promise<boolean> {
  const claimed = await queryOne<{ id: string }>(
    `update redeem_tokens
     set is_used = true, used_at = now(), status = 'used'
     where id = $1 and is_used = false and status = 'active'
     returning id`,
    [tokenId],
  );
  return Boolean(claimed?.id);
}

export async function markTokenAsUsed(tokenId: string) {
  await claimTokenAtomically(tokenId);
}
