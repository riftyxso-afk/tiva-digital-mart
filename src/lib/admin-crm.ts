import { isUuid, query, queryOne, toIsoString, toNullableIsoString } from "@/lib/db";
import { mapProductRow } from "@/lib/recommendations";
import { getSiteSettings } from "@/lib/settings";
import type {
  Category,
  CrmCustomer,
  Order,
  OrderDelivery,
  OrderItem,
  Product,
  PromoCode,
  PromoPopup,
  RedeemToken,
  ShareProof,
  SiteSettings,
} from "@/types/store";

function mapOrderRow(
  row: Record<string, unknown>,
  itemsByOrder: Map<string, OrderItem[]>,
  tokensByOrder: Map<string, RedeemToken[]>,
  deliveriesByOrder: Map<string, OrderDelivery[]>,
): Order {
  const id = String(row.id);
  return {
    id,
    order_number: String(row.order_number),
    customer_name: String(row.customer_name),
    customer_phone: String(row.customer_phone),
    customer_email: row.customer_email ? String(row.customer_email) : null,
    address: String(row.address),
    province: String(row.province),
    city: String(row.city),
    district: String(row.district),
    postal_code: String(row.postal_code),
    note: row.note ? String(row.note) : null,
    payment_method: String(row.payment_method),
    shipping_method: String(row.shipping_method),
    subtotal: Number(row.subtotal ?? 0),
    shipping_cost: Number(row.shipping_cost ?? 0),
    admin_fee: Number(row.admin_fee ?? 0),
    total: Number(row.total ?? 0),
    payment_status: row.payment_status as Order["payment_status"],
    order_status: row.order_status as Order["order_status"],
    tracking_number: row.tracking_number ? String(row.tracking_number) : null,
    duitku_reference: row.duitku_reference ? String(row.duitku_reference) : null,
    duitku_payment_url: row.duitku_payment_url ? String(row.duitku_payment_url) : null,
    duitku_va_number: row.duitku_va_number ? String(row.duitku_va_number) : null,
    paid_at: toNullableIsoString(row.paid_at),
    payment_proof_url: row.payment_proof_url ? String(row.payment_proof_url) : null,
    payment_proof_note: row.payment_proof_note ? String(row.payment_proof_note) : null,
    payment_proof_submitted_at: toNullableIsoString(row.payment_proof_submitted_at),
    approved_by: row.approved_by ? String(row.approved_by) : null,
    approved_at: toNullableIsoString(row.approved_at),
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
    order_items: itemsByOrder.get(id) ?? [],
    redeem_tokens: tokensByOrder.get(id) ?? [],
    order_deliveries: deliveriesByOrder.get(id) ?? [],
  };
}

export async function fetchOrdersWithRelations(limit = 100): Promise<Order[]> {
  const orderRows = await query<Record<string, unknown>>(
    `select * from orders order by created_at desc limit $1`,
    [limit],
  );
  if (!orderRows.length) return [];

  const orderIds = orderRows.map((o) => String(o.id));
  const [itemRows, tokenRows, deliveryRows] = await Promise.all([
    query<Record<string, unknown>>(
      `select * from order_items where order_id = any($1::uuid[]) order by created_at asc`,
      [orderIds],
    ),
    query<Record<string, unknown>>(
      `select * from redeem_tokens where order_id = any($1::uuid[]) order by created_at desc`,
      [orderIds],
    ),
    query<Record<string, unknown>>(
      `select * from order_deliveries where order_id = any($1::uuid[]) order by delivered_at asc`,
      [orderIds],
    ),
  ]);

  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const r of itemRows) {
    const oid = String(r.order_id);
    const list = itemsByOrder.get(oid) ?? [];
    list.push({
      id: String(r.id),
      order_id: oid,
      product_id: r.product_id ? String(r.product_id) : null,
      product_name: String(r.product_name),
      price: Number(r.price ?? 0),
      quantity: Number(r.quantity ?? 1),
      cost_price: r.cost_price != null ? Number(r.cost_price) : null,
      supplier_link: r.supplier_link ? String(r.supplier_link) : null,
      created_at: toIsoString(r.created_at),
    });
    itemsByOrder.set(oid, list);
  }

  const tokensByOrder = new Map<string, RedeemToken[]>();
  for (const t of tokenRows) {
    const oid = String(t.order_id);
    const list = tokensByOrder.get(oid) ?? [];
    list.push({
      id: String(t.id),
      token: String(t.token),
      order_id: oid,
      product_id: t.product_id ? String(t.product_id) : null,
      status: t.status as RedeemToken["status"],
      is_used: Boolean(t.is_used),
      used_at: toNullableIsoString(t.used_at),
      expires_at: toNullableIsoString(t.expires_at),
      created_at: toIsoString(t.created_at),
    });
    tokensByOrder.set(oid, list);
  }

  const deliveriesByOrder = new Map<string, OrderDelivery[]>();
  for (const d of deliveryRows) {
    const oid = String(d.order_id);
    const list = deliveriesByOrder.get(oid) ?? [];
    list.push({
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
    });
    deliveriesByOrder.set(oid, list);
  }

  return orderRows.map((row) => mapOrderRow(row, itemsByOrder, tokensByOrder, deliveriesByOrder));
}

export async function fetchAllCategories(): Promise<Category[]> {
  const rows = await query<Record<string, unknown>>(
    `select * from categories order by name asc`,
  );
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    slug: String(r.slug),
    description: r.description ? String(r.description) : null,
    created_at: toIsoString(r.created_at),
  }));
}

export async function fetchAllProducts(): Promise<Product[]> {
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
     order by p.created_at desc`,
  );
  return rows.map(mapProductRow);
}

export async function fetchProductById(id: string): Promise<Product | null> {
  if (!isUuid(id)) return null;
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
     where p.id = $1
     limit 1`,
    [id],
  );
  return row ? mapProductRow(row) : null;
}

export async function fetchAllPromoPopups(): Promise<PromoPopup[]> {
  const rows = await query<Record<string, unknown>>(
    `select * from promo_popups order by is_active desc, updated_at desc, created_at desc`,
  );
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title),
    body: r.body ? String(r.body) : null,
    image_url: r.image_url ? String(r.image_url) : null,
    cta_label: r.cta_label ? String(r.cta_label) : null,
    cta_url: r.cta_url ? String(r.cta_url) : null,
    popup_type: r.popup_type === "announcement" ? "announcement" : "promo",
    highlight_text: r.highlight_text ? String(r.highlight_text) : null,
    cta_prefix: r.cta_prefix ? String(r.cta_prefix) : null,
    display_mode: r.display_mode === "poster" ? "poster" : "card",
    is_active: Boolean(r.is_active),
    starts_at: toNullableIsoString(r.starts_at),
    ends_at: toNullableIsoString(r.ends_at),
    created_at: toIsoString(r.created_at),
    updated_at: toIsoString(r.updated_at),
  }));
}

export async function fetchAllPromoCodes(): Promise<PromoCode[]> {
  const rows = await query<Record<string, unknown>>(
    `select * from promo_codes order by created_at desc`,
  );
  return rows.map((r) => ({
    id: String(r.id),
    code: String(r.code),
    description: r.description ? String(r.description) : null,
    discount_type: r.discount_type === "fixed" ? "fixed" : "percent",
    discount_value: Number(r.discount_value ?? 0),
    requires_share_proof: Boolean(r.requires_share_proof),
    is_active: Boolean(r.is_active),
    starts_at: toNullableIsoString(r.starts_at),
    ends_at: toNullableIsoString(r.ends_at),
    created_at: toIsoString(r.created_at),
    updated_at: toIsoString(r.updated_at),
  }));
}

export async function fetchShareProofs(limit = 50): Promise<ShareProof[]> {
  const rows = await query<Record<string, unknown>>(
    `select * from share_proofs order by created_at desc limit $1`,
    [limit],
  );
  return rows.map((r) => ({
    id: String(r.id),
    order_id: r.order_id ? String(r.order_id) : null,
    customer_phone: r.customer_phone ? String(r.customer_phone) : null,
    customer_email: r.customer_email ? String(r.customer_email) : null,
    promo_code: String(r.promo_code),
    proof_image_url: r.proof_image_url ? String(r.proof_image_url) : null,
    proof_text: r.proof_text ? String(r.proof_text) : null,
    status: (r.status as ShareProof["status"]) ?? "pending",
    approved_by: r.approved_by ? String(r.approved_by) : null,
    approved_at: toNullableIsoString(r.approved_at),
    created_at: toIsoString(r.created_at),
  }));
}

async function fetchSavedCrmCustomers(): Promise<CrmCustomer[]> {
  const rows = await query<Record<string, unknown>>(
    `select * from crm_customers order by created_at desc`,
  );
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    phone: String(r.phone),
    email: r.email ? String(r.email) : null,
    city: r.city ? String(r.city) : null,
    segment: (r.segment as CrmCustomer["segment"]) ?? "leads",
    tags: Array.isArray(r.tags) ? (r.tags as string[]) : [],
    notes: r.notes ? String(r.notes) : null,
    total_orders: Number(r.total_orders ?? 0),
    total_spent: Number(r.total_spent ?? 0),
    last_order_at: toNullableIsoString(r.last_order_at),
    created_at: toIsoString(r.created_at),
    recent_orders: [],
  }));
}

export function deriveCustomersFromOrders(
  orders: Order[],
  savedCustomers: CrmCustomer[],
): CrmCustomer[] {
  const byPhone = new Map<string, CrmCustomer>();
  for (const c of savedCustomers) {
    byPhone.set(c.phone, {
      ...c,
      tags: c.tags ?? [],
      token_claims: 0,
      recent_orders: [],
    });
  }

  for (const order of orders) {
    const key = order.customer_phone;
    const existing = byPhone.get(key);
    const firstProduct = order.order_items?.[0]?.product_name ?? "Pesanan";
    const orderSummary = {
      id: order.id,
      order_number: order.order_number,
      product_name: firstProduct,
      total: order.total,
      status: order.order_status,
      created_at: new Date(order.created_at).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
    };

    if (existing) {
      if (!existing.recent_orders?.some((r) => r.id === order.id)) {
        existing.recent_orders = [...(existing.recent_orders ?? []), orderSummary].slice(0, 6);
      }
      existing.token_claims = (existing.token_claims ?? 0) + (order.redeem_tokens?.length ?? 0);
      if (!savedCustomers.some((s) => s.phone === key)) {
        existing.total_orders += 1;
        if (order.payment_status === "paid") existing.total_spent += order.total;
        if (existing.total_orders >= 4 || existing.total_spent >= 500000) existing.segment = "vip";
        else if (existing.total_orders >= 2) existing.segment = "repeat";
      }
    } else {
      byPhone.set(key, {
        id: `ord-cust-${order.id}`,
        name: order.customer_name,
        phone: order.customer_phone,
        email: order.customer_email,
        city: order.city,
        segment: order.order_status === "waiting_payment" ? "followup" : "leads",
        tags: [order.shipping_method === "digital" ? "Digital" : "Fisik"],
        notes: order.note,
        total_orders: 1,
        total_spent: order.payment_status === "paid" ? order.total : 0,
        token_claims: order.redeem_tokens?.length ?? 0,
        last_order_at: order.created_at,
        created_at: order.created_at,
        recent_orders: [orderSummary],
      });
    }
  }

  return Array.from(byPhone.values()).sort((a, b) => b.total_spent - a.total_spent);
}

export async function getAdminOverviewData() {
  const [orders, products, savedCustomers, promoCodes] = await Promise.all([
    fetchOrdersWithRelations(100),
    fetchAllProducts(),
    fetchSavedCrmCustomers(),
    fetchAllPromoCodes(),
  ]);
  const customers = deriveCustomersFromOrders(orders, savedCustomers);
  return { orders, products, customers, promoCodes };
}

export async function getAdminOrdersData() {
  const orders = await fetchOrdersWithRelations(200);
  return { orders };
}

export async function getAdminProductsData() {
  const [products, categories] = await Promise.all([fetchAllProducts(), fetchAllCategories()]);
  return { products, categories };
}

export async function getAdminPromosAndSettingsData(): Promise<{
  promoCodes: PromoCode[];
  shareProofs: ShareProof[];
  popups: PromoPopup[];
  settings: SiteSettings;
}> {
  const [settings, promoCodes, shareProofs, popups] = await Promise.all([
    getSiteSettings(),
    fetchAllPromoCodes(),
    fetchShareProofs(50),
    fetchAllPromoPopups(),
  ]);
  return { promoCodes, shareProofs, popups, settings };
}
