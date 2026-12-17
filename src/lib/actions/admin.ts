"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { isUuid, query, queryOne, toIsoString, withTransaction } from "@/lib/db";
import { imageFileToDataUrl } from "@/lib/image";
import { markOrderPaidAndFulfill } from "@/lib/order-fulfillment";
import { categorySchema, productSchema } from "@/lib/validations";
import type { Category, OrderDelivery, Product, RedeemToken } from "@/types/store";

const nullableNumber = (value: unknown) => (value === "" || value == null ? null : Number(value));
const nullableString = (value: unknown) =>
  value === "" || value == null ? null : String(value).trim() || null;

function sanitizeIntInput(raw: FormDataEntryValue | null) {
  if (raw == null) return "";
  const cleaned = String(raw).replace(/[^\d]/g, "");
  return cleaned;
}

export async function upsertProductAction(
  formData: FormData,
): Promise<{ ok: true; product: Product } | { ok: false; error: string } | void> {
  await requireAdmin();

  const inline = formData.get("inline") === "1";
  const rawEntries = Object.fromEntries(formData.entries());
  const rawWarrantyFlag = formData.get("has_warranty");
  const hasWarrantyFlag = rawWarrantyFlag === "true" || rawWarrantyFlag === "on" || rawWarrantyFlag === "1";

  const parsed = productSchema.safeParse({
    ...rawEntries,
    price: sanitizeIntInput(formData.get("price")),
    compare_at_price: sanitizeIntInput(formData.get("compare_at_price")),
    cost_price: sanitizeIntInput(formData.get("cost_price")),
    stock: sanitizeIntInput(formData.get("stock")) || "0",
    weight: sanitizeIntInput(formData.get("weight")),
    has_warranty: hasWarrantyFlag,
    is_active: formData.get("is_active") === "on",
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    const fieldName = firstIssue?.path?.[0] ? String(firstIssue.path[0]) : "";
    const detail = fieldName ? `Kolom "${fieldName}" belum valid.` : "Pastikan kategori, nama, harga & deskripsi sudah diisi.";
    if (inline) return { ok: false, error: `Data produk belum valid. ${detail}` };
    throw new Error(`Data produk belum valid. ${detail}`);
  }

  const id = formData.get("id")?.toString();
  const imageFile = formData.get("image_file");
  const clearImage = formData.get("clear_image") === "1";
  let imageUrl = clearImage ? null : nullableString(parsed.data.image_url);

  if (imageFile instanceof File && imageFile.size > 0) {
    try {
      imageUrl = await imageFileToDataUrl(imageFile, 5 * 1024 * 1024);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Upload gambar gagal.";
      if (inline) return { ok: false, error: msg };
      throw new Error(msg);
    }
  }

  const benefits =
    parsed.data.benefits
      ?.split("\n")
      .map((item) => item.trim())
      .filter(Boolean) ?? [];

  const warrantyText = parsed.data.has_warranty
    ? nullableString(parsed.data.warranty_text) || "Garansi 7 Hari"
    : null;

  const values = [
    parsed.data.name,
    parsed.data.slug,
    parsed.data.category_id,
    parsed.data.product_type,
    parsed.data.description,
    benefits,
    imageUrl,
    parsed.data.price,
    nullableNumber(parsed.data.compare_at_price),
    nullableNumber(parsed.data.cost_price),
    parsed.data.stock,
    nullableNumber(parsed.data.weight),
    nullableString(parsed.data.badge),
    nullableString(parsed.data.supplier_link),
    nullableString(parsed.data.digital_file_link),
    nullableString(parsed.data.digital_delivery_note),
    parsed.data.has_warranty,
    warrantyText,
    parsed.data.is_active,
  ];

  try {
    let savedRow: Record<string, unknown> | null = null;
    if (isUuid(id)) {
      savedRow = await queryOne<Record<string, unknown>>(
        `update products set
           name = $1,
           slug = $2,
           category_id = $3,
           product_type = $4,
           description = $5,
           benefits = $6,
           image_url = $7,
           price = $8,
           compare_at_price = $9,
           cost_price = $10,
           stock = $11,
           weight = $12,
           badge = $13,
           supplier_link = $14,
           digital_file_link = $15,
           digital_delivery_note = $16,
           has_warranty = $17,
           warranty_text = $18,
           is_active = $19
         where id = $20
         returning *`,
        [...values, id],
      );
    } else {
      savedRow = await queryOne<Record<string, unknown>>(
        `insert into products (
           name, slug, category_id, product_type, description, benefits, image_url,
           price, compare_at_price, cost_price, stock, weight, badge,
           supplier_link, digital_file_link, digital_delivery_note, has_warranty, warranty_text, is_active
         ) values (
           $1, $2, $3, $4, $5, $6, $7,
           $8, $9, $10, $11, $12, $13,
           $14, $15, $16, $17, $18, $19
         )
         returning *`,
        values,
      );
    }

    if (!savedRow) {
      throw new Error("Produk gagal disimpan ke database.");
    }

    const catRow = savedRow.category_id
      ? await queryOne<Record<string, unknown>>(
          `select * from categories where id = $1 limit 1`,
          [savedRow.category_id],
        )
      : null;

    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/admin");
    revalidatePath("/admin/products");

    if (inline) {
      const product: Product = {
        id: String(savedRow.id),
        name: String(savedRow.name),
        slug: String(savedRow.slug),
        category_id: savedRow.category_id ? String(savedRow.category_id) : null,
        product_type: savedRow.product_type as Product["product_type"],
        description: savedRow.description ? String(savedRow.description) : null,
        benefits: Array.isArray(savedRow.benefits) ? (savedRow.benefits as string[]) : [],
        image_url: savedRow.image_url ? String(savedRow.image_url) : null,
        price: Number(savedRow.price),
        compare_at_price: savedRow.compare_at_price != null ? Number(savedRow.compare_at_price) : null,
        cost_price: savedRow.cost_price != null ? Number(savedRow.cost_price) : null,
        stock: Number(savedRow.stock ?? 0),
        weight: savedRow.weight != null ? Number(savedRow.weight) : null,
        badge: savedRow.badge ? String(savedRow.badge) : null,
        supplier_link: savedRow.supplier_link ? String(savedRow.supplier_link) : null,
        digital_file_link: savedRow.digital_file_link ? String(savedRow.digital_file_link) : null,
        digital_file_url: savedRow.digital_file_url ? String(savedRow.digital_file_url) : null,
        digital_delivery_note: savedRow.digital_delivery_note ? String(savedRow.digital_delivery_note) : null,
        has_warranty: Boolean(savedRow.has_warranty),
        warranty_text: savedRow.warranty_text ? String(savedRow.warranty_text) : null,
        is_active: Boolean(savedRow.is_active),
        created_at: toIsoString(savedRow.created_at),
        updated_at: toIsoString(savedRow.updated_at),
        categories: catRow
          ? {
              id: String(catRow.id),
              name: String(catRow.name),
              slug: String(catRow.slug),
              description: catRow.description ? String(catRow.description) : null,
              created_at: toIsoString(catRow.created_at),
            }
          : null,
      };
      return { ok: true, product };
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Gagal menyimpan produk.";
    if (inline) return { ok: false, error: msg };
    throw error;
  }

  redirect("/admin/products");
}

export async function deleteProductAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!isUuid(id)) throw new Error("ID produk tidak valid.");
  await query(`delete from products where id = $1`, [id]);
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
}

export async function toggleProductAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!isUuid(id)) throw new Error("ID produk tidak valid.");
  const nextActive = formData.get("is_active") !== "true";
  await query(`update products set is_active = $1 where id = $2`, [nextActive, id]);
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin/products");
}

export async function upsertCategoryAction(
  formData: FormData,
): Promise<{ ok: true; category: Category } | void> {
  await requireAdmin();
  const inline = formData.get("inline") === "1";
  const parsed = categorySchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) throw new Error("Data kategori belum valid.");
  const id = formData.get("id")?.toString();
  const description = parsed.data.description?.trim() || null;

  const row = isUuid(id)
    ? await queryOne<Record<string, unknown>>(
        `update categories set name = $1, slug = $2, description = $3 where id = $4 returning *`,
        [parsed.data.name, parsed.data.slug, description, id],
      )
    : await queryOne<Record<string, unknown>>(
        `insert into categories (name, slug, description) values ($1, $2, $3) returning *`,
        [parsed.data.name, parsed.data.slug, description],
      );

  if (!row) throw new Error("Kategori gagal disimpan.");

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");

  if (inline) {
    return {
      ok: true,
      category: {
        id: String(row.id),
        name: String(row.name),
        slug: String(row.slug),
        description: row.description ? String(row.description) : null,
        created_at: toIsoString(row.created_at),
      },
    };
  }
}

export async function deleteCategoryAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!isUuid(id)) throw new Error("ID kategori tidak valid.");
  await query(`delete from categories where id = $1`, [id]);
  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/products");
}

export async function updateOrderAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!isUuid(id)) throw new Error("ID order tidak valid.");
  const paymentStatus = String(formData.get("payment_status"));
  const orderStatus = String(formData.get("order_status"));
  const trackingNumber = nullableString(formData.get("tracking_number"));

  await query(
    `update orders
     set payment_status = $1,
         order_status = $2,
         tracking_number = $3,
         paid_at = case when $1 = 'paid' and paid_at is null then now() else paid_at end
     where id = $4`,
    [paymentStatus, orderStatus, trackingNumber, id],
  );
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/order/${id}`);
}

export async function approvePaymentAction(
  formData: FormData,
): Promise<{ ok: true; token: RedeemToken; deliveries: OrderDelivery[] }> {
  const admin = await requireAdmin();
  const orderId = String(formData.get("id") ?? "");
  if (!isUuid(orderId)) throw new Error("ID order tidak valid.");

  const result = await markOrderPaidAndFulfill({ orderId, actorId: admin.userId, allowCancelled: true });
  if (!result.ok) throw new Error("Order tidak ditemukan.");

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/crm");
  revalidatePath("/admin/products");
  revalidatePath(`/order/${orderId}`);

  return { ok: true, token: result.token, deliveries: result.deliveries };
}

export async function rejectPaymentAction(formData: FormData) {
  await requireAdmin();
  const orderId = String(formData.get("id") ?? "");
  if (!isUuid(orderId)) throw new Error("ID order tidak valid.");

  await query(
    `update orders
     set payment_status = 'rejected',
         order_status = 'payment_rejected'
     where id = $1`,
    [orderId],
  );
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/order/${orderId}`);
}

/**
 * Deletes orders (items, tokens, deliveries and QRIS payments cascade) and resyncs the CRM rows of the
 * affected buyers from the orders that remain. A buyer left with no orders is removed from the CRM.
 * Inventory accounts already handed out stay marked as assigned so they are never sold twice.
 */
export async function deleteOrdersAction(
  orderIds: string[],
): Promise<{ ok: true; deleted: number; crmUpdated: number; crmRemoved: number } | { ok: false; error: string }> {
  await requireAdmin();
  const ids = Array.from(new Set((orderIds ?? []).filter((id) => isUuid(id)))).slice(0, 100);
  if (!ids.length) return { ok: false, error: "Pilih minimal satu pesanan." };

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

  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath("/admin/crm");
  return { ok: true, ...result };
}
