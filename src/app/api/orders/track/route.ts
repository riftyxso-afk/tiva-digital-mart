import { NextRequest, NextResponse } from "next/server";
import { query, toIsoString, toNullableIsoString } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function normalizePhoneDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("62")) return `0${digits.slice(2)}`;
  return digits;
}

function maskCustomerName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Pembeli";
  if (parts.length === 1) {
    const word = parts[0];
    return word.length <= 2 ? word : `${word.slice(0, 2)}${"*".repeat(Math.min(4, word.length - 2))}`;
  }
  return `${parts[0]} ${parts[1][0]?.toUpperCase() ?? ""}.`;
}

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`order-track:${ip}`, 25, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Terlalu banyak pencarian. Coba lagi dalam ${rl.retryAfterSec} detik.` },
      { status: 429 },
    );
  }

  const rawQuery = (request.nextUrl.searchParams.get("q") ?? "").trim();
  if (rawQuery.length < 6) {
    return NextResponse.json(
      { ok: false, error: "Masukkan Nomor Order lengkap (CRD-...) atau Nomor WhatsApp aktif." },
      { status: 400 },
    );
  }

  const normalizedUpper = rawQuery.toUpperCase();
  const phoneDigits = normalizePhoneDigits(rawQuery);
  const phoneIntl = phoneDigits.startsWith("0") ? `62${phoneDigits.slice(1)}` : phoneDigits;

  // Strict exact match on order_number OR exact normalized phone (>= 9 digits) — prevents wildcard scraping
  const orderRows = await query<Record<string, unknown>>(
    `select
       o.id,
       o.order_number,
       o.customer_name,
       o.city,
       o.province,
       o.payment_method,
       o.shipping_method,
       o.subtotal,
       o.shipping_cost,
       o.admin_fee,
       o.total,
       o.payment_status,
       o.order_status,
       o.tracking_number,
       o.paid_at,
       o.payment_proof_url,
       o.payment_proof_submitted_at,
       o.approved_at,
       o.created_at,
       o.updated_at,
       coalesce(
         (select count(*)::int from order_deliveries d where d.order_id = o.id),
         0
       ) as delivery_count,
       coalesce(
         (select count(*)::int from redeem_tokens rt where rt.order_id = o.id and rt.status = 'active'),
         0
       ) as active_token_count
     from orders o
     where upper(o.order_number) = $1
        or (
          length($2) >= 9
          and (
            regexp_replace(o.customer_phone, '[^0-9]', '', 'g') = $2
            or regexp_replace(o.customer_phone, '[^0-9]', '', 'g') = $3
          )
        )
     order by o.created_at desc
     limit 10`,
    [normalizedUpper, phoneDigits, phoneIntl],
  );

  if (orderRows.length === 0) {
    return NextResponse.json({ ok: true, orders: [] });
  }

  const orderIds = orderRows.map((row) => String(row.id));
  const itemRows = await query<Record<string, unknown>>(
    `select
       oi.id,
       oi.order_id,
       oi.product_name,
       oi.price,
       oi.quantity,
       p.product_type,
       p.image_url,
       c.name as category_name
     from order_items oi
     left join products p on p.id = oi.product_id
     left join categories c on c.id = p.category_id
     where oi.order_id = any($1::uuid[])
     order by oi.created_at asc`,
    [orderIds],
  );

  const itemsByOrder = new Map<
    string,
    {
      id: string;
      product_name: string;
      price: number;
      quantity: number;
      product_type: "digital" | "physical";
      image_url: string | null;
      category_name: string | null;
    }[]
  >();

  for (const row of itemRows) {
    const orderId = String(row.order_id);
    const list = itemsByOrder.get(orderId) ?? [];
    list.push({
      id: String(row.id),
      product_name: String(row.product_name),
      price: Number(row.price ?? 0),
      quantity: Number(row.quantity ?? 1),
      product_type: row.product_type === "physical" ? "physical" : "digital",
      image_url: row.image_url ? String(row.image_url) : null,
      category_name: row.category_name ? String(row.category_name) : null,
    });
    itemsByOrder.set(orderId, list);
  }

  const orders = orderRows.map((row) => {
    const id = String(row.id);
    const items = itemsByOrder.get(id) ?? [];
    const hasDigital = items.some((i) => i.product_type === "digital") || items.length === 0;
    const hasPhysical = items.some((i) => i.product_type === "physical");

    return {
      id,
      order_number: String(row.order_number),
      customer_label: maskCustomerName(String(row.customer_name ?? "")),
      destination_summary: [row.city, row.province]
        .map((v) => String(v ?? "").trim())
        .filter((v) => v && v !== "-")
        .join(", "),
      payment_method: String(row.payment_method ?? ""),
      shipping_method: String(row.shipping_method ?? ""),
      subtotal: Number(row.subtotal ?? 0),
      shipping_cost: Number(row.shipping_cost ?? 0),
      admin_fee: Number(row.admin_fee ?? 0),
      total: Number(row.total ?? 0),
      payment_status: String(row.payment_status ?? "pending"),
      order_status: String(row.order_status ?? "pending"),
      tracking_number: row.tracking_number ? String(row.tracking_number) : null,
      has_payment_proof: Boolean(row.payment_proof_url),
      has_deliveries: Number(row.delivery_count ?? 0) > 0,
      delivery_count: Number(row.delivery_count ?? 0),
      has_active_token: Number(row.active_token_count ?? 0) > 0,
      has_digital: hasDigital,
      has_physical: hasPhysical,
      paid_at: toNullableIsoString(row.paid_at),
      payment_proof_submitted_at: toNullableIsoString(row.payment_proof_submitted_at),
      approved_at: toNullableIsoString(row.approved_at),
      created_at: toIsoString(row.created_at),
      updated_at: toIsoString(row.updated_at),
      items,
    };
  });

  return NextResponse.json({ ok: true, orders });
}
