"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createShareProof } from "@/lib/actions/settings";
import { calculatePromoDiscount, getActivePromoCode } from "@/lib/settings";
import { createClient } from "@/lib/supabase/server";
import { checkoutSchema } from "@/lib/validations";
import type { CartItem, Order, Product } from "@/types/store";

export async function getCategories() {
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("*").order("name");
  return data ?? [];
}

export async function getProducts(options?: { activeOnly?: boolean; category?: string; query?: string; sort?: string; limit?: number }) {
  const supabase = await createClient();
  let query = supabase.from("products").select("*, categories(*)");

  if (options?.activeOnly ?? true) query = query.eq("is_active", true);
  if (options?.category) query = query.eq("categories.slug", options.category);
  if (options?.query) query = query.ilike("name", `%${options.query}%`);

  if (options?.sort === "termurah") query = query.order("price", { ascending: true });
  else if (options?.sort === "termahal") query = query.order("price", { ascending: false });
  else if (options?.sort === "promo") query = query.not("compare_at_price", "is", null).order("compare_at_price", { ascending: false });
  else query = query.order("created_at", { ascending: false });

  if (options?.limit) query = query.limit(options.limit);

  const { data } = await query;
  return (data ?? []) as Product[];
}

export async function getProductBySlug(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("*, categories(*)")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();
  return data as Product | null;
}

export async function getOrder(orderId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("orders")
    .select("*, order_items(*), redeem_tokens(*)")
    .or(`id.eq.${orderId},order_number.eq.${orderId}`)
    .single();
  return data as Order | null;
}

export async function createOrderAction(payload: { form: unknown; items: CartItem[] }) {
  const parsed = checkoutSchema.safeParse(payload.form);
  if (!parsed.success) return { error: "Data checkout belum lengkap." };
  if (!payload.items.length) return { error: "Keranjang masih kosong." };

  const supabase = await createClient();
  const productIds = payload.items.map((item) => item.id);
  const { data: products } = await supabase.from("products").select("*").in("id", productIds).eq("is_active", true);
  const productMap = new Map((products ?? []).map((product) => [product.id, product as Product]));

  const orderItems = payload.items.map((item) => {
    const product = productMap.get(item.id);
    if (!product) throw new Error("Produk tidak ditemukan");
    return {
      product_id: product.id,
      product_name: product.name,
      price: product.price,
      quantity: item.quantity,
      cost_price: product.cost_price,
      supplier_link: product.supplier_link,
    };
  });

  const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const formInput = payload.form as Record<string, unknown>;
  const promoCode = String(formInput.promo_code ?? "").trim().toUpperCase();
  const promo = promoCode ? await getActivePromoCode(promoCode) : null;
  if (promoCode && !promo) return { error: "Kode promo tidak aktif atau tidak ditemukan." };
  const shareProofFile = formInput.share_proof_file;
  if (promo?.requires_share_proof && !(shareProofFile instanceof File && shareProofFile.size > 0)) return { error: "Upload bukti share dulu untuk membuka promo." };
  const promoDiscount = calculatePromoDiscount(promo, subtotal);
  const hasPhysical = payload.items.some((item) => item.product_type === "physical");
  const shipping_cost = parsed.data.shipping_method === "express" ? 25000 : parsed.data.shipping_method === "regular" && hasPhysical ? 15000 : 0;
  const admin_fee = parsed.data.payment_method === "qris" ? 1000 : 0;
  const total = subtotal - promoDiscount + shipping_cost + admin_fee;
  const order_number = `TDM-${Date.now().toString().slice(-8)}`;
  const proof = promo?.requires_share_proof && shareProofFile instanceof File ? await createShareProof(supabase, { file: shareProofFile, promoCode: promo.code, customerPhone: parsed.data.customer_phone, customerEmail: parsed.data.customer_email || null, proofText: String(formInput.share_proof_text ?? "") || null }) : null;
  const promoNote = promoDiscount > 0 ? `Promo ${promo?.code}: -${promoDiscount}${proof ? ` | Share proof: ${proof.id}` : ""}` : "";

  const { data: order, error } = await supabase
    .from("orders")
    .insert({ ...parsed.data, note: promoNote ? `${parsed.data.note ?? ""}\n${promoNote}`.trim() : parsed.data.note, order_number, subtotal, shipping_cost, admin_fee, total, payment_status: "pending", order_status: "waiting_payment" })
    .select()
    .single();

  if (error || !order) return { error: error?.message ?? "Gagal membuat pesanan." };

  const { error: itemError } = await supabase
    .from("order_items")
    .insert(orderItems.map((item) => ({ ...item, order_id: order.id })));

  if (itemError) return { error: itemError.message };
  if (proof) await supabase.from("share_proofs").update({ order_id: order.id }).eq("id", proof.id);

  // Duitku integration is available in src/lib/duitku.ts, but checkout stays manual until credentials are ready.

  revalidatePath("/admin");
  redirect(`/payment-instruction/${order.id}`);
}
