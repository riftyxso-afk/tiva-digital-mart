"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getOptionalUserId } from "@/lib/auth";
import { isUuid, query, toIsoString, withTransaction } from "@/lib/db";
import { imageFileToDataUrl } from "@/lib/image";
import { grantOrderAccessCookie } from "@/lib/order-access";
import { notifyOrderTelegram } from "@/lib/order-notifications";
import { calculatePromoDiscount, getActivePromoCode } from "@/lib/settings";
import { checkoutSchema } from "@/lib/validations";
import type { CartItem } from "@/types/store";

export async function createOrderAction(payload: {
  form: unknown;
  items: CartItem[];
  returnResult?: boolean;
}) {
  const parsed = checkoutSchema.safeParse(payload.form);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message;
    return {
      ok: false as const,
      error: firstIssue || "Pastikan Nomor HP dan Email aktif sudah terisi dengan benar.",
    };
  }
  if (!Array.isArray(payload.items) || !payload.items.length) {
    return { ok: false as const, error: "Keranjang masih kosong." };
  }
  if (payload.items.length > 25) {
    return { ok: false as const, error: "Maksimal 25 jenis produk per transaksi." };
  }

  const formInput = payload.form as Record<string, unknown>;
  const promoCode = String(formInput.promo_code ?? "").trim().toUpperCase();
  const productIds = payload.items.map((item) => item.id).filter(isUuid);

  if (productIds.length !== payload.items.length) {
    return {
      ok: false as const,
      error: "Item di keranjang sudah tidak valid. Silakan pilih ulang produk dari katalog.",
    };
  }

  const dbProducts = await query<Record<string, unknown>>(
    `select id, name, price, stock, cost_price, supplier_link, product_type
     from products
     where id = any($1::uuid[]) and is_active = true`,
    [productIds],
  );

  const productMap = new Map(dbProducts.map((p) => [String(p.id), p]));

  const orderItems: {
    product_id: string;
    product_name: string;
    price: number;
    quantity: number;
    cost_price: number | null;
    supplier_link: string | null;
    product_type: string;
  }[] = [];

  for (const item of payload.items) {
    const product = productMap.get(item.id);
    if (!product) {
      return { ok: false as const, error: `Produk "${item.name}" tidak tersedia atau sudah nonaktif.` };
    }
    const qty = Math.min(50, Math.max(1, Math.floor(Number(item.quantity) || 1)));
    const dbStock = Number(product.stock ?? 0);
    if (dbStock < qty) {
      return {
        ok: false as const,
        error: `Stok produk "${String(product.name)}" tidak mencukupi (tersisa ${Math.max(0, dbStock)}).`,
      };
    }
    const dbPrice = Number(product.price);
    if (!Number.isFinite(dbPrice) || dbPrice < 0) {
      return { ok: false as const, error: `Harga produk "${String(product.name)}" tidak valid.` };
    }

    orderItems.push({
      product_id: String(product.id),
      product_name: String(product.name),
      price: dbPrice,
      quantity: qty,
      cost_price: product.cost_price != null ? Number(product.cost_price) : null,
      supplier_link: product.supplier_link ? String(product.supplier_link) : null,
      product_type: String(product.product_type),
    });
  }

  const hasPhysical = orderItems.some((item) => item.product_type === "physical");
  const shipping_cost =
    parsed.data.shipping_method === "express"
      ? 25000
      : parsed.data.shipping_method === "regular" && hasPhysical
        ? 15000
        : 0;
  const admin_fee = parsed.data.payment_method === "qris" ? 1000 : 0;
  const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const promo = promoCode ? await getActivePromoCode(promoCode) : null;
  if (promoCode && !promo) {
    return { ok: false as const, error: "Kode promo tidak aktif atau tidak ditemukan." };
  }

  const shareProofFile = formInput.share_proof_file;
  let proofDataUrl: string | null = null;
  if (promo?.requires_share_proof) {
    if (!(shareProofFile instanceof File && shareProofFile.size > 0)) {
      return { ok: false as const, error: "Upload bukti share dulu untuk membuka promo." };
    }
    try {
      proofDataUrl = await imageFileToDataUrl(shareProofFile, 2 * 1024 * 1024);
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "File bukti share tidak valid.",
      };
    }
  }

  const promoDiscount = calculatePromoDiscount(promo, subtotal);
  const total = Math.max(0, subtotal - promoDiscount + shipping_cost + admin_fee);
  const order_number = `CRD-${Date.now().toString().slice(-8)}`;
  const userId = await getOptionalUserId();

  const rawEmail = parsed.data.customer_email.trim();
  const derivedName =
    (parsed.data.customer_name || "").trim() ||
    (rawEmail.includes("@") ? rawEmail.split("@")[0].replace(/[._-]+/g, " ").trim() : "") ||
    `Pembeli ${parsed.data.customer_phone.slice(-4)}`;
  const safeAddress = (parsed.data.address || "").trim() || (hasPhysical ? "-" : "Pengiriman Digital");
  const safeProvince = (parsed.data.province || "").trim() || "-";
  const safeCity = (parsed.data.city || "").trim() || "-";
  const safeDistrict = (parsed.data.district || "").trim() || "-";
  const safePostalCode = (parsed.data.postal_code || "").trim() || "-";
  const safeShippingMethod = parsed.data.shipping_method || (hasPhysical ? "regular" : "digital");

  const createdOrder = await withTransaction(async (client) => {
    let proofId: string | null = null;
    if (promo?.requires_share_proof && proofDataUrl) {
      const proofRes = await client.query<{ id: string }>(
        `insert into share_proofs (
           customer_phone, customer_email, promo_code, proof_image_url, proof_text, status
         ) values ($1, $2, $3, $4, $5, 'pending')
         returning id`,
        [
          parsed.data.customer_phone,
          rawEmail || null,
          promo.code,
          proofDataUrl,
          String(formInput.share_proof_text ?? "") || null,
        ],
      );
      proofId = proofRes.rows[0]?.id ?? null;
    }

    const promoNote =
      promoDiscount > 0
        ? `Promo ${promo?.code}: -${promoDiscount}${proofId ? ` | Share proof: ${proofId}` : ""}`
        : "";
    const finalNote = promoNote
      ? `${parsed.data.note ?? ""}\n${promoNote}`.trim()
      : parsed.data.note || null;

    const orderRes = await client.query<{
      id: string;
      order_number: string;
      payment_method: string;
      total: number;
      created_at: Date | string;
    }>(
      `insert into orders (
         order_number, user_id, customer_name, customer_phone, customer_email,
         address, province, city, district, postal_code, note,
         payment_method, shipping_method, subtotal, shipping_cost, admin_fee, total,
         payment_status, order_status
       ) values (
         $1, $2, $3, $4, $5,
         $6, $7, $8, $9, $10, $11,
         $12, $13, $14, $15, $16, $17,
         'pending', 'waiting_payment'
       )
       returning id, order_number, payment_method, total, created_at`,
      [
        order_number,
        userId,
        derivedName,
        parsed.data.customer_phone,
        rawEmail || null,
        safeAddress,
        safeProvince,
        safeCity,
        safeDistrict,
        safePostalCode,
        finalNote,
        parsed.data.payment_method,
        safeShippingMethod,
        subtotal,
        shipping_cost,
        admin_fee,
        total,
      ],
    );

    const order = orderRes.rows[0];

    for (const item of orderItems) {
      await client.query(
        `insert into order_items (
           order_id, product_id, product_name, price, quantity, cost_price, supplier_link
         ) values ($1, $2, $3, $4, $5, $6, $7)`,
        [
          order.id,
          item.product_id,
          item.product_name,
          item.price,
          item.quantity,
          item.cost_price,
          item.supplier_link,
        ],
      );
    }

    if (proofId) {
      await client.query(`update share_proofs set order_id = $1 where id = $2`, [order.id, proofId]);
    }

    const existingCustomer = await client.query<{ id: string }>(
      `select id from crm_customers where phone = $1 limit 1`,
      [parsed.data.customer_phone],
    );
    if (existingCustomer.rows[0]) {
      await client.query(
        `update crm_customers
         set name = $1,
             email = coalesce($2, email),
             city = coalesce($3, city),
             total_orders = total_orders + 1,
             last_order_at = now()
         where id = $4`,
        [
          derivedName,
          rawEmail || null,
          safeCity === "-" ? null : safeCity,
          existingCustomer.rows[0].id,
        ],
      );
    } else {
      await client.query(
        `insert into crm_customers (
           name, phone, email, city, segment, tags, notes, total_orders, total_spent, last_order_at
         ) values ($1, $2, $3, $4, 'followup', $5, $6, 1, 0, now())`,
        [
          derivedName,
          parsed.data.customer_phone,
          rawEmail || null,
          safeCity === "-" ? null : safeCity,
          [hasPhysical ? "Fisik" : "Digital"],
          parsed.data.note || null,
        ],
      );
    }

    return order;
  });

  // Bind signed HttpOnly order ownership cookie so the buyer can immediately access their order
  await grantOrderAccessCookie(createdOrder.id);
  notifyOrderTelegram(createdOrder.id, "created");

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/crm");

  if (payload.returnResult) {
    return {
      ok: true as const,
      order: {
        id: createdOrder.id,
        order_number: createdOrder.order_number,
        payment_method: createdOrder.payment_method,
        total: Number(createdOrder.total),
        created_at: toIsoString(createdOrder.created_at),
      },
    };
  }

  redirect(`/payment-instruction/${createdOrder.id}`);
}
