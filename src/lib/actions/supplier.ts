"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isUuid, query, queryOne, toIsoString, withTransaction } from "@/lib/db";
import { parseAccountLines } from "@/lib/delivery-parser";
import { createRedeemTokenForOrder } from "@/lib/redeem";
import {
  createSupplierOrder,
  fetchSupplierBalance,
  fetchSupplierProducts,
  getSupplierConfig,
  type SupplierBalance,
  type SupplierProduct,
} from "@/lib/supplier";
import { SUPPLIER_LINK_PREFIX, SUPPLIER_NAME } from "@/lib/supplier-shared";
import type { OrderDelivery } from "@/types/store";

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60) || `produk-${Date.now()}`
  );
}

export async function saveSupplierConfigAction(formData: FormData): Promise<{ ok: true }> {
  await requireAdmin();
  const apiKey = String(formData.get("aisubs_api_key") ?? "").trim();
  const baseUrl = String(formData.get("aisubs_base_url") ?? "").trim();
  if (baseUrl && !/^https:\/\/[^\s]+$/i.test(baseUrl)) {
    throw new Error("Base URL supplier harus diawali https://");
  }

  await withTransaction(async (client) => {
    if (apiKey) {
      await client.query(
        `insert into site_settings (key, value, updated_at)
         values ('aisubs_api_key', $1, now())
         on conflict (key) do update set value = excluded.value, updated_at = now()`,
        [apiKey],
      );
    }
    if (baseUrl) {
      await client.query(
        `insert into site_settings (key, value, updated_at)
         values ('aisubs_base_url', $1, now())
         on conflict (key) do update set value = excluded.value, updated_at = now()`,
        [baseUrl],
      );
    }
  });

  revalidatePath("/admin/supplier");
  revalidatePath("/admin/settings");
  return { ok: true };
}

export async function loadSupplierCatalogAction(search?: string): Promise<{
  configured: boolean;
  baseUrl: string;
  source: "env" | "database" | "none";
  balance: SupplierBalance | null;
  products: SupplierProduct[];
  importedSupplierIds: string[];
  error?: string;
}> {
  await requireAdmin();
  const cfg = await getSupplierConfig();

  const existingImported = await query<{ supplier_link: string | null }>(
    `select supplier_link from products where supplier_link like $1`,
    [`${SUPPLIER_LINK_PREFIX}%`],
  );
  const importedSupplierIds = existingImported
    .map((r) => r.supplier_link?.slice(SUPPLIER_LINK_PREFIX.length) ?? "")
    .filter(Boolean);

  if (!cfg.apiKey) {
    return {
      configured: false,
      baseUrl: cfg.baseUrl,
      source: cfg.source,
      balance: null,
      products: [],
      importedSupplierIds,
    };
  }

  const [balRes, prodRes] = await Promise.all([
    fetchSupplierBalance(),
    fetchSupplierProducts({ search }),
  ]);

  return {
    configured: true,
    baseUrl: cfg.baseUrl,
    source: cfg.source,
    balance: balRes.ok ? balRes.balance : null,
    products: prodRes.ok ? prodRes.products : [],
    importedSupplierIds,
    error: !prodRes.ok ? prodRes.error : !balRes.ok ? balRes.error : undefined,
  };
}

export async function importSupplierProductsAction(payload: {
  categoryId?: string | null;
  badge?: string | null;
  items: {
    supplierId: string;
    name: string;
    description: string;
    costPrice: number;
    sellingPrice: number;
    compareAtPrice: number | null;
    stock: number;
    imageUrl?: string | null;
    requiresEmail?: boolean;
  }[];
}): Promise<{ ok: true; created: number; updated: number } | { ok: false; error: string }> {
  await requireAdmin();
  if (!payload.items.length) {
    return { ok: false, error: "Pilih minimal 1 produk supplier untuk diimport." };
  }

  let created = 0;
  let updated = 0;

  try {
    await withTransaction(async (client) => {
      let categoryId = isUuid(payload.categoryId) ? payload.categoryId : null;
      if (!categoryId) {
        const existingCat = await client.query<{ id: string }>(
          `select id from categories where slug = 'produk-digital' limit 1`,
        );
        if (existingCat.rows[0]) {
          categoryId = existingCat.rows[0].id;
        } else {
          const newCat = await client.query<{ id: string }>(
            `insert into categories (name, slug, description)
             values ('Produk Digital', 'produk-digital', 'Akun premium, software, dan aset digital instan.')
             returning id`,
          );
          categoryId = newCat.rows[0]?.id ?? null;
        }
      }

      for (const item of payload.items) {
        const supplierLink = `${SUPPLIER_LINK_PREFIX}${item.supplierId}`;
        const existing = await client.query<{ id: string }>(
          `select id from products where supplier_link = $1 limit 1`,
          [supplierLink],
        );

        const deliveryNote = item.requiresEmail
          ? "Produk aktivasi email — pastikan email di checkout aktif."
          : "Akun / kode produk otomatis tampil di Status Pesanan & menu Redeem setelah pembayaran diverifikasi.";

        if (existing.rows[0]) {
          await client.query(
            `update products
             set name = $1,
                 category_id = coalesce($2, category_id),
                 description = $3,
                 price = $4,
                 compare_at_price = $5,
                 cost_price = $6,
                 stock = $7,
                 badge = coalesce($8, badge),
                 is_active = true
             where id = $9`,
            [
              item.name,
              categoryId,
              item.description || "Produk digital resmi dengan garansi & proses cepat.",
              Math.max(0, Math.round(item.sellingPrice)),
              item.compareAtPrice ? Math.round(item.compareAtPrice) : null,
              Math.max(0, Math.round(item.costPrice)),
              Math.max(0, Math.floor(item.stock)),
              payload.badge?.trim() || null,
              existing.rows[0].id,
            ],
          );
          updated += 1;
        } else {
          const baseSlug = slugify(item.name);
          const slugExists = await client.query<{ id: string }>(
            `select id from products where slug = $1 limit 1`,
            [baseSlug],
          );
          const finalSlug = slugExists.rows[0]
            ? `${baseSlug}-${item.supplierId.slice(-4).toLowerCase()}`
            : baseSlug;

          await client.query(
            `insert into products (
               name, slug, category_id, product_type, description, benefits, image_url,
               price, compare_at_price, cost_price, stock, badge,
               supplier_link, digital_delivery_note, delivery_format, is_active
             ) values (
               $1, $2, $3, 'digital', $4, $5, $6,
               $7, $8, $9, $10, $11,
               $12, $13, 'account_credentials', true
             )`,
            [
              item.name,
              finalSlug,
              categoryId,
              item.description || "Produk digital resmi dengan proses instan.",
              [
                "Stok real-time terhubung langsung ke supplier resmi",
                "Pengiriman instan ke halaman Status Pesanan & Redeem",
                "Dukungan CS AI & Live Chat Admin 24/7",
              ],
              item.imageUrl || "/images/prod-prompt-pack.jpg",
              Math.max(0, Math.round(item.sellingPrice)),
              item.compareAtPrice ? Math.round(item.compareAtPrice) : null,
              Math.max(0, Math.round(item.costPrice)),
              Math.max(0, Math.floor(item.stock)),
              payload.badge?.trim() || "Dikirim Admin",
              supplierLink,
              deliveryNote,
            ],
          );
          created += 1;
        }
      }
    });
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Gagal mengimport produk supplier ke database.",
    };
  }

  revalidatePath("/");
  revalidatePath("/products");
  revalidatePath("/admin");
  revalidatePath("/admin/products");
  revalidatePath("/admin/supplier");
  return { ok: true, created, updated };
}

export async function fulfillOrderFromSupplierAction(
  orderId: string,
): Promise<
  | { ok: true; deliveries: OrderDelivery[]; balanceAfter: number | null; message: string }
  | { ok: false; error: string }
> {
  const admin = await requireAdmin();
  if (!isUuid(orderId)) return { ok: false, error: "ID order tidak valid." };

  const order = await queryOne<{
    id: string;
    order_number: string;
    customer_email: string | null;
  }>(`select id, order_number, customer_email from orders where id = $1 limit 1`, [orderId]);
  if (!order) return { ok: false, error: "Order tidak ditemukan." };

  const items = await query<{
    product_id: string | null;
    product_name: string;
    quantity: number;
    supplier_link: string | null;
  }>(
    `select
       oi.product_id,
       oi.product_name,
       oi.quantity,
       coalesce(oi.supplier_link, p.supplier_link) as supplier_link
     from order_items oi
     left join products p on p.id = oi.product_id
     where oi.order_id = $1`,
    [orderId],
  );

  const supplierItems = items.filter((item) => item.supplier_link?.startsWith(SUPPLIER_LINK_PREFIX));
  if (!supplierItems.length) {
    return {
      ok: false,
      error: `Order ini tidak memiliki produk dari supplier ${SUPPLIER_NAME}.`,
    };
  }

  // Items that already got a delivery are skipped, so a second click never adds duplicate rows.
  const deliveredRows = await query<{ product_id: string | null }>(
    `select distinct product_id from order_deliveries where order_id = $1`,
    [orderId],
  );
  const alreadyDelivered = new Set(deliveredRows.map((r) => r.product_id).filter(Boolean));
  const currency = process.env.SUPPLIER_CURRENCY === "USD" ? "USD" : "IDR";

  const createdDeliveries: OrderDelivery[] = [];
  let latestBalance: number | null = null;

  for (const item of supplierItems) {
    if (item.product_id && alreadyDelivered.has(item.product_id)) continue;
    const supplierProductId = item.supplier_link!.slice(SUPPLIER_LINK_PREFIX.length);
    const qty = Math.max(1, Number(item.quantity || 1));
    // Stable per order + product: retries (or a double click) never buy twice at the supplier.
    const clientOrderId = `${order.order_number}-${(item.product_id ?? supplierProductId).replace(/-/g, "").slice(0, 12)}`;
    const supRes = await createSupplierOrder({
      productId: supplierProductId,
      quantity: qty,
      clientOrderId,
      currency,
    });

    if (!supRes.ok) {
      return { ok: false, error: supRes.error };
    }
    if (!supRes.deliveredKey) {
      return {
        ok: false,
        error: `Supplier belum mengirim produk (status: ${supRes.status || "tidak diketahui"}). Coba lagi beberapa saat; order tidak akan dibeli dua kali.`,
      };
    }

    const rawText = supRes.deliveredKey || JSON.stringify(supRes.raw, null, 2);
    const parsedAccounts = parseAccountLines(rawText);

    if (parsedAccounts.length > 0) {
      for (const acc of parsedAccounts) {
        const row = await queryOne<Record<string, unknown>>(
          `insert into order_deliveries (
             order_id, product_id, product_name, delivery_type,
             account_email, account_password, two_factor_secret, extra_note,
             txt_file_name, txt_file_content, delivered_by
           ) values ($1, $2, $3, 'account', $4, $5, $6, $7, $8, $9, $10)
           returning *`,
          [
            orderId,
            item.product_id,
            item.product_name,
            acc.account_email,
            acc.account_password,
            acc.two_factor_secret,
            acc.extra_note || (supRes.supplierOrderId ? `Supplier Order #${supRes.supplierOrderId}` : null),
            `${order.order_number}-supplier.txt`,
            rawText,
            admin.userId,
          ],
        );
        if (row) {
          createdDeliveries.push({
            id: String(row.id),
            order_id: String(row.order_id),
            product_id: row.product_id ? String(row.product_id) : null,
            product_name: String(row.product_name),
            delivery_type: "account",
            account_email: row.account_email ? String(row.account_email) : null,
            account_password: row.account_password ? String(row.account_password) : null,
            two_factor_secret: row.two_factor_secret ? String(row.two_factor_secret) : null,
            extra_note: row.extra_note ? String(row.extra_note) : null,
            txt_file_name: row.txt_file_name ? String(row.txt_file_name) : null,
            txt_file_content: row.txt_file_content ? String(row.txt_file_content) : null,
            delivered_by: row.delivered_by ? String(row.delivered_by) : null,
            delivered_at: toIsoString(row.delivered_at),
          });
        }
      }
    } else {
      const row = await queryOne<Record<string, unknown>>(
        `insert into order_deliveries (
           order_id, product_id, product_name, delivery_type,
           extra_note, txt_file_name, txt_file_content, delivered_by
         ) values ($1, $2, $3, 'txt_file', $4, $5, $6, $7)
         returning *`,
        [
          orderId,
          item.product_id,
          item.product_name,
          supRes.supplierOrderId ? `Supplier Order #${supRes.supplierOrderId}` : `Produk dari supplier ${SUPPLIER_NAME}`,
          `${order.order_number}-supplier.txt`,
          rawText,
          admin.userId,
        ],
      );
      if (row) {
        createdDeliveries.push({
          id: String(row.id),
          order_id: String(row.order_id),
          product_id: row.product_id ? String(row.product_id) : null,
          product_name: String(row.product_name),
          delivery_type: "txt_file",
          account_email: null,
          account_password: null,
          two_factor_secret: null,
          extra_note: row.extra_note ? String(row.extra_note) : null,
          txt_file_name: row.txt_file_name ? String(row.txt_file_name) : null,
          txt_file_content: row.txt_file_content ? String(row.txt_file_content) : null,
          delivered_by: row.delivered_by ? String(row.delivered_by) : null,
          delivered_at: toIsoString(row.delivered_at),
        });
      }
    }
  }

  if (createdDeliveries.length) {
    const bal = await fetchSupplierBalance();
    if (bal.ok) latestBalance = currency === "USD" ? bal.balance.balance_usd : bal.balance.balance_idr;
  }

  await query(
    `update orders
     set payment_status = 'paid',
         order_status = 'approved',
         approved_by = $1,
         approved_at = coalesce(approved_at, now()),
         paid_at = coalesce(paid_at, now())
     where id = $2`,
    [admin.userId, orderId],
  );
  await createRedeemTokenForOrder(orderId);

  revalidatePath("/admin/orders");
  revalidatePath(`/order/${orderId}`);

  return {
    ok: true,
    deliveries: createdDeliveries,
    balanceAfter: latestBalance,
    message: `Berhasil order ke supplier & mengirim ${createdDeliveries.length} item ke customer!`,
  };
}
