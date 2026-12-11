"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isUuid, query, queryOne, toIsoString, toNullableIsoString, withTransaction } from "@/lib/db";
import { parseAccountLines } from "@/lib/delivery-parser";
import type { OrderDelivery, ProductInventoryItem } from "@/types/store";

const MAX_TXT_SIZE = 2 * 1024 * 1024;

function mapInventoryRow(row: Record<string, unknown>): ProductInventoryItem {
  return {
    id: String(row.id),
    product_id: String(row.product_id),
    account_email: String(row.account_email),
    account_password: String(row.account_password),
    two_factor_secret: row.two_factor_secret ? String(row.two_factor_secret) : null,
    extra_note: row.extra_note ? String(row.extra_note) : null,
    raw_line: row.raw_line ? String(row.raw_line) : null,
    status: (row.status as ProductInventoryItem["status"]) ?? "available",
    order_id: row.order_id ? String(row.order_id) : null,
    assigned_at: toNullableIsoString(row.assigned_at),
    created_at: toIsoString(row.created_at),
  };
}

function mapDeliveryRow(row: Record<string, unknown>): OrderDelivery {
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

export async function getProductInventoryAction(
  productId: string,
): Promise<{
  ok: true;
  items: ProductInventoryItem[];
  deliveryFileName: string | null;
  deliveryFileContent: string | null;
}> {
  await requireAdmin();
  if (!isUuid(productId)) {
    return { ok: true, items: [], deliveryFileName: null, deliveryFileContent: null };
  }

  const [rows, prod] = await Promise.all([
    query<Record<string, unknown>>(
      `select * from product_inventory_items where product_id = $1 order by status asc, created_at desc limit 200`,
      [productId],
    ),
    queryOne<{ delivery_file_name: string | null; delivery_file_content: string | null }>(
      `select delivery_file_name, delivery_file_content from products where id = $1 limit 1`,
      [productId],
    ),
  ]);

  return {
    ok: true,
    items: rows.map(mapInventoryRow),
    deliveryFileName: prod?.delivery_file_name ?? null,
    deliveryFileContent: prod?.delivery_file_content ?? null,
  };
}

export async function addProductInventoryItemAction(payload: {
  productId: string;
  accountEmail: string;
  accountPassword: string;
  twoFactorSecret?: string | null;
  extraNote?: string | null;
}): Promise<{ ok: true; item: ProductInventoryItem; availableCount: number } | { ok: false; error: string }> {
  await requireAdmin();
  if (!isUuid(payload.productId)) return { ok: false, error: "ID produk tidak valid." };
  if (!payload.accountEmail.trim() || !payload.accountPassword.trim()) {
    return { ok: false, error: "Email/Username dan Password wajib diisi." };
  }

  const email = payload.accountEmail.trim();
  const pw = payload.accountPassword.trim();
  const tfa = payload.twoFactorSecret?.trim() || null;
  const note = payload.extraNote?.trim() || null;
  const rawLine = [email, pw, tfa, note].filter(Boolean).join("|");

  const { item, availableCount } = await withTransaction(async (client) => {
    const inserted = await client.query<Record<string, unknown>>(
      `insert into product_inventory_items (
         product_id, account_email, account_password, two_factor_secret, extra_note, raw_line, status
       ) values ($1, $2, $3, $4, $5, $6, 'available')
       returning *`,
      [payload.productId, email, pw, tfa, note, rawLine],
    );
    const countRes = await client.query<{ cnt: string }>(
      `select count(*)::text as cnt from product_inventory_items where product_id = $1 and status = 'available'`,
      [payload.productId],
    );
    const cnt = Number(countRes.rows[0]?.cnt ?? 0);
    await client.query(
      `update products set stock = $1, delivery_format = 'account_credentials' where id = $2`,
      [cnt, payload.productId],
    );
    return { item: mapInventoryRow(inserted.rows[0]), availableCount: cnt };
  });

  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");
  return { ok: true, item, availableCount };
}

export async function importProductInventoryTxtAction(
  formData: FormData,
): Promise<
  | { ok: true; importedCount: number; availableCount: number; items: ProductInventoryItem[]; fileName?: string }
  | { ok: false; error: string }
> {
  await requireAdmin();
  const productId = String(formData.get("product_id") ?? "");
  const mode = String(formData.get("mode") ?? "stock_lines");
  if (!isUuid(productId)) return { ok: false, error: "ID produk tidak valid." };

  const txtFile = formData.get("txt_file");
  let content = String(formData.get("raw_text") ?? "").trim();
  let fileName = String(formData.get("file_name") ?? "").trim() || "akun-produk.txt";

  if (txtFile instanceof File && txtFile.size > 0) {
    if (txtFile.size > MAX_TXT_SIZE) return { ok: false, error: "Ukuran file .txt maksimal 2 MB." };
    fileName = txtFile.name || fileName;
    content = (await txtFile.text()).trim();
  }

  if (!content) {
    return { ok: false, error: "Isi file .txt atau daftar akun masih kosong." };
  }

  if (mode === "attach_file") {
    await query(
      `update products
       set delivery_format = 'txt_file',
           delivery_file_name = $1,
           delivery_file_content = $2
       where id = $3`,
      [fileName, content, productId],
    );
    const rows = await query<Record<string, unknown>>(
      `select * from product_inventory_items where product_id = $1 order by status asc, created_at desc limit 200`,
      [productId],
    );
    revalidatePath("/admin/products");
    return {
      ok: true,
      importedCount: 1,
      availableCount: rows.filter((r) => r.status === "available").length,
      items: rows.map(mapInventoryRow),
      fileName,
    };
  }

  const parsedLines = parseAccountLines(content);
  if (!parsedLines.length) {
    return {
      ok: false,
      error: "Format baris tidak dikenali. Gunakan format email|password|2fa|catatan atau email:password:2fa per baris.",
    };
  }

  const { inserted, availableCount } = await withTransaction(async (client) => {
    const out: ProductInventoryItem[] = [];
    for (const entry of parsedLines) {
      const res = await client.query<Record<string, unknown>>(
        `insert into product_inventory_items (
           product_id, account_email, account_password, two_factor_secret, extra_note, raw_line, status
         ) values ($1, $2, $3, $4, $5, $6, 'available')
         returning *`,
        [
          productId,
          entry.account_email,
          entry.account_password,
          entry.two_factor_secret,
          entry.extra_note,
          entry.raw_line,
        ],
      );
      if (res.rows[0]) out.push(mapInventoryRow(res.rows[0]));
    }
    const countRes = await client.query<{ cnt: string }>(
      `select count(*)::text as cnt from product_inventory_items where product_id = $1 and status = 'available'`,
      [productId],
    );
    const cnt = Number(countRes.rows[0]?.cnt ?? 0);
    await client.query(
      `update products set stock = $1, delivery_format = 'account_credentials' where id = $2`,
      [cnt, productId],
    );
    return { inserted: out, availableCount: cnt };
  });

  revalidatePath("/admin/products");
  revalidatePath("/products");
  revalidatePath("/");
  return { ok: true, importedCount: inserted.length, availableCount, items: inserted, fileName };
}

export async function deleteProductInventoryItemAction(
  itemId: string,
  productId: string,
): Promise<{ ok: true; availableCount: number }> {
  await requireAdmin();
  if (!isUuid(itemId) || !isUuid(productId)) throw new Error("ID tidak valid.");

  const availableCount = await withTransaction(async (client) => {
    await client.query(`delete from product_inventory_items where id = $1`, [itemId]);
    const countRes = await client.query<{ cnt: string }>(
      `select count(*)::text as cnt from product_inventory_items where product_id = $1 and status = 'available'`,
      [productId],
    );
    const cnt = Number(countRes.rows[0]?.cnt ?? 0);
    await client.query(`update products set stock = $1 where id = $2`, [cnt, productId]);
    return cnt;
  });

  revalidatePath("/admin/products");
  return { ok: true, availableCount };
}

export async function saveOrderDeliveryAction(
  formData: FormData,
): Promise<{ ok: true; deliveries: OrderDelivery[] } | { ok: false; error: string }> {
  const admin = await requireAdmin();
  const orderId = String(formData.get("order_id") ?? "");
  if (!isUuid(orderId)) return { ok: false, error: "ID order tidak valid." };

  const productName = String(formData.get("product_name") ?? "").trim() || "Produk Digital";
  const accountEmail = String(formData.get("account_email") ?? "").trim() || null;
  const accountPassword = String(formData.get("account_password") ?? "").trim() || null;
  const twoFactorSecret = String(formData.get("two_factor_secret") ?? "").trim() || null;
  const extraNote = String(formData.get("extra_note") ?? "").trim() || null;
  const parseTxtIntoAccounts = formData.get("parse_txt_accounts") === "1";

  const txtFile = formData.get("txt_file");
  let txtFileName = String(formData.get("txt_file_name") ?? "").trim() || null;
  let txtFileContent = String(formData.get("txt_file_content") ?? "").trim() || null;

  if (txtFile instanceof File && txtFile.size > 0) {
    if (txtFile.size > MAX_TXT_SIZE) {
      return { ok: false, error: "Ukuran file .txt maksimal 2 MB." };
    }
    txtFileName = txtFile.name || "delivery.txt";
    txtFileContent = (await txtFile.text()).trim();
  }

  if (!accountEmail && !accountPassword && !txtFileContent) {
    return {
      ok: false,
      error: "Isi minimal Email & Password akun atau unggah file .txt pengiriman.",
    };
  }

  const inserted: OrderDelivery[] = [];

  await withTransaction(async (client) => {
    if (parseTxtIntoAccounts && txtFileContent) {
      const parsed = parseAccountLines(txtFileContent);
      if (parsed.length > 0) {
        for (const item of parsed) {
          const res = await client.query<Record<string, unknown>>(
            `insert into order_deliveries (
               order_id, product_name, delivery_type, account_email, account_password,
               two_factor_secret, extra_note, txt_file_name, txt_file_content, delivered_by
             ) values ($1, $2, 'account', $3, $4, $5, $6, $7, $8, $9)
             returning *`,
            [
              orderId,
              productName,
              item.account_email,
              item.account_password,
              item.two_factor_secret,
              item.extra_note || extraNote,
              txtFileName,
              txtFileContent,
              admin.userId,
            ],
          );
          if (res.rows[0]) inserted.push(mapDeliveryRow(res.rows[0]));
        }
        return;
      }
    }

    const deliveryType = accountEmail || accountPassword ? "account" : "txt_file";
    const res = await client.query<Record<string, unknown>>(
      `insert into order_deliveries (
         order_id, product_name, delivery_type, account_email, account_password,
         two_factor_secret, extra_note, txt_file_name, txt_file_content, delivered_by
       ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       returning *`,
      [
        orderId,
        productName,
        deliveryType,
        accountEmail,
        accountPassword,
        twoFactorSecret,
        extraNote,
        txtFileName,
        txtFileContent,
        admin.userId,
      ],
    );
    if (res.rows[0]) inserted.push(mapDeliveryRow(res.rows[0]));
  });

  revalidatePath("/admin/orders");
  revalidatePath(`/order/${orderId}`);
  return { ok: true, deliveries: inserted };
}

export async function deleteOrderDeliveryAction(
  deliveryId: string,
  orderId: string,
): Promise<{ ok: true }> {
  await requireAdmin();
  if (!isUuid(deliveryId)) throw new Error("ID delivery tidak valid.");
  await query(`delete from order_deliveries where id = $1`, [deliveryId]);
  revalidatePath("/admin/orders");
  revalidatePath(`/order/${orderId}`);
  return { ok: true };
}

export async function autoAssignInventoryForOrder(
  orderId: string,
  adminUserId?: string,
): Promise<OrderDelivery[]> {
  const admin = await requireAdmin();
  if (!isUuid(orderId)) return [];
  const actorId = adminUserId || admin.userId;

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
