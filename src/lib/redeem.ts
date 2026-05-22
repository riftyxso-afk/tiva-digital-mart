import { randomBytes } from "crypto";
import { createClient } from "@/lib/supabase/server";

type TokenRow = {
  id: string;
  token: string;
  order_id: string;
  product_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  status: string;
  is_used: boolean;
  used_at: string | null;
  expires_at: string | null;
  orders?: { order_number: string } | null;
};

export function generateRedeemToken() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(8);
  const chars = Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join("");
  return `TIVA-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}

export async function createRedeemTokenForOrder(orderId: string) {
  const supabase = await createClient();
  const { data: existing } = await supabase.from("redeem_tokens").select("*").eq("order_id", orderId).maybeSingle();
  if (existing) return existing as TokenRow;

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("*, order_items(product_id)")
    .eq("id", orderId)
    .single();
  if (orderError || !order) throw new Error(orderError?.message ?? "Order tidak ditemukan.");

  const firstProductId = order.order_items?.[0]?.product_id ?? null;
  const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
  for (let attempt = 0; attempt < 5; attempt++) {
    const token = generateRedeemToken();
    const { data, error } = await supabase
      .from("redeem_tokens")
      .insert({
        token,
        order_id: order.id,
        product_id: firstProductId,
        customer_name: order.customer_name,
        customer_phone: order.customer_phone,
        customer_email: order.customer_email,
        expires_at: expiresAt,
      })
      .select("*")
      .single();
    if (!error && data) return data as TokenRow;
    if (!error || !error.message.includes("duplicate")) throw new Error(error?.message ?? "Gagal membuat token.");
  }
  throw new Error("Gagal membuat token unik.");
}

export async function validateRedeemToken(token: string) {
  const supabase = await createClient();
  const normalized = token.trim().toUpperCase();
  const { data, error } = await supabase
    .from("redeem_tokens")
    .select("*, orders(order_number)")
    .eq("token", normalized)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return { ok: false as const, error: "Token tidak valid" };

  const row = data as TokenRow;
  if (row.expires_at && new Date(row.expires_at) < new Date()) {
    await supabase.from("redeem_tokens").update({ status: "expired" }).eq("id", row.id);
    return { ok: false as const, error: "Token kadaluarsa" };
  }
  if (row.is_used || row.status === "used") return { ok: false as const, error: "Token sudah digunakan" };
  if (row.status !== "active") return { ok: false as const, error: "Token tidak aktif" };

  return { ok: true as const, token: row };
}

export async function markTokenAsUsed(tokenId: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("redeem_tokens")
    .update({ is_used: true, used_at: new Date().toISOString(), status: "used" })
    .eq("id", tokenId)
    .eq("is_used", false);
  if (error) throw new Error(error.message);
}
