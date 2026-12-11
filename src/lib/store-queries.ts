import { isUuid, query, queryOne, toIsoString, toNullableIsoString } from "@/lib/db";
import { mapProductRow } from "@/lib/recommendations";
import type { Category, Order, OrderDelivery, OrderItem, Product, RedeemToken } from "@/types/store";

export type OrderWithOwner = Order & { user_id: string | null };

export async function getCategories(): Promise<Category[]> {
  const rows = await query<Record<string, unknown>>(`select * from categories order by name asc`);
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    slug: String(r.slug),
    description: r.description ? String(r.description) : null,
    created_at: toIsoString(r.created_at),
  }));
}

export async function getProducts(options?: {
  activeOnly?: boolean;
  category?: string;
  query?: string;
  sort?: string;
  limit?: number;
}): Promise<Product[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (options?.activeOnly ?? true) {
    conditions.push("p.is_active = true");
  }
  if (options?.category) {
    params.push(options.category);
    conditions.push(`c.slug = $${params.length}`);
  }
  if (options?.query) {
    params.push(`%${options.query.trim()}%`);
    conditions.push(`(p.name ilike $${params.length} or p.description ilike $${params.length})`);
  }
  if (options?.sort === "promo") {
    conditions.push("p.compare_at_price is not null and p.compare_at_price > p.price");
  }

  let orderBy = "p.created_at desc";
  if (options?.sort === "termurah") orderBy = "p.price asc";
  else if (options?.sort === "termahal") orderBy = "p.price desc";
  else if (options?.sort === "promo") orderBy = "(p.compare_at_price - p.price) desc";

  const whereClause = conditions.length ? `where ${conditions.join(" and ")}` : "";
  let limitClause = "";
  if (options?.limit) {
    params.push(options.limit);
    limitClause = `limit $${params.length}`;
  }

  const rows = await query<Parameters<typeof mapProductRow>[0]>(
    `select
       p.*,
       c.id as cat_id,
       c.name as cat_name,
       c.slug as cat_slug,
       c.description as cat_description,
       c.created_at as cat_created_at
     from products p
     left join categories c on c.id = p.category_id
     ${whereClause}
     order by ${orderBy}
     ${limitClause}`,
    params,
  );

  return rows.map(mapProductRow);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const row = await queryOne<Parameters<typeof mapProductRow>[0]>(
    `select
       p.*,
       c.id as cat_id,
       c.name as cat_name,
       c.slug as cat_slug,
       c.description as cat_description,
       c.created_at as cat_created_at
     from products p
     left join categories c on c.id = p.category_id
     where p.slug = $1 and p.is_active = true
     limit 1`,
    [slug],
  );
  return row ? mapProductRow(row) : null;
}

export async function getOrder(orderId: string): Promise<OrderWithOwner | null> {
  const orderRow = isUuid(orderId)
    ? await queryOne<Record<string, unknown>>(
        `select * from orders where id = $1 limit 1`,
        [orderId],
      )
    : await queryOne<Record<string, unknown>>(
        `select * from orders where order_number = $1 limit 1`,
        [orderId],
      );

  if (!orderRow) return null;
  const oid = String(orderRow.id);

  const [itemRows, tokenRows, deliveryRows] = await Promise.all([
    query<Record<string, unknown>>(
      `select * from order_items where order_id = $1 order by created_at asc`,
      [oid],
    ),
    query<Record<string, unknown>>(
      `select * from redeem_tokens where order_id = $1 order by created_at desc`,
      [oid],
    ),
    query<Record<string, unknown>>(
      `select * from order_deliveries where order_id = $1 order by delivered_at asc`,
      [oid],
    ),
  ]);

  const orderItems: OrderItem[] = itemRows.map((r) => ({
    id: String(r.id),
    order_id: oid,
    product_id: r.product_id ? String(r.product_id) : null,
    product_name: String(r.product_name),
    price: Number(r.price ?? 0),
    quantity: Number(r.quantity ?? 1),
    cost_price: r.cost_price != null ? Number(r.cost_price) : null,
    supplier_link: r.supplier_link ? String(r.supplier_link) : null,
    created_at: toIsoString(r.created_at),
  }));

  const redeemTokens: RedeemToken[] = tokenRows.map((t) => ({
    id: String(t.id),
    token: String(t.token),
    order_id: oid,
    product_id: t.product_id ? String(t.product_id) : null,
    status: t.status as RedeemToken["status"],
    is_used: Boolean(t.is_used),
    used_at: toNullableIsoString(t.used_at),
    expires_at: toNullableIsoString(t.expires_at),
    created_at: toIsoString(t.created_at),
  }));

  const orderDeliveries: OrderDelivery[] = deliveryRows.map((d) => ({
    id: String(d.id),
    order_id: oid,
    product_id: d.product_id ? String(d.product_id) : null,
    product_name: String(d.product_name),
    delivery_type: (d.delivery_type as OrderDelivery["delivery_type"]) ?? "account",
    account_email: d.account_email ? String(d.account_email) : null,
    account_password: d.account_password ? String(d.account_password) : null,
    two_factor_secret: d.two_factor_secret ? String(d.two_factor_secret) : null,
    extra_note: d.extra_note ? String(d.extra_note) : null,
    txt_file_name: d.txt_file_name ? String(d.txt_file_name) : null,
    txt_file_content: d.txt_file_content ? String(d.txt_file_content) : null,
    delivered_by: d.delivered_by ? String(d.delivered_by) : null,
    delivered_at: toIsoString(d.delivered_at),
  }));

  return {
    id: oid,
    user_id: orderRow.user_id ? String(orderRow.user_id) : null,
    order_number: String(orderRow.order_number),
    customer_name: String(orderRow.customer_name),
    customer_phone: String(orderRow.customer_phone),
    customer_email: orderRow.customer_email ? String(orderRow.customer_email) : null,
    address: String(orderRow.address),
    province: String(orderRow.province),
    city: String(orderRow.city),
    district: String(orderRow.district),
    postal_code: String(orderRow.postal_code),
    note: orderRow.note ? String(orderRow.note) : null,
    payment_method: String(orderRow.payment_method),
    shipping_method: String(orderRow.shipping_method),
    subtotal: Number(orderRow.subtotal ?? 0),
    shipping_cost: Number(orderRow.shipping_cost ?? 0),
    admin_fee: Number(orderRow.admin_fee ?? 0),
    total: Number(orderRow.total ?? 0),
    payment_status: orderRow.payment_status as Order["payment_status"],
    order_status: orderRow.order_status as Order["order_status"],
    tracking_number: orderRow.tracking_number ? String(orderRow.tracking_number) : null,
    duitku_reference: orderRow.duitku_reference ? String(orderRow.duitku_reference) : null,
    duitku_payment_url: orderRow.duitku_payment_url ? String(orderRow.duitku_payment_url) : null,
    duitku_va_number: orderRow.duitku_va_number ? String(orderRow.duitku_va_number) : null,
    paid_at: toNullableIsoString(orderRow.paid_at),
    payment_proof_url: orderRow.payment_proof_url ? String(orderRow.payment_proof_url) : null,
    payment_proof_note: orderRow.payment_proof_note ? String(orderRow.payment_proof_note) : null,
    payment_proof_submitted_at: toNullableIsoString(orderRow.payment_proof_submitted_at),
    approved_by: orderRow.approved_by ? String(orderRow.approved_by) : null,
    approved_at: toNullableIsoString(orderRow.approved_at),
    created_at: toIsoString(orderRow.created_at),
    updated_at: toIsoString(orderRow.updated_at),
    order_items: orderItems,
    redeem_tokens: redeemTokens,
    order_deliveries: orderDeliveries,
  };
}
