import { NextResponse } from "next/server";
import { query, queryOne, toIsoString } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { claimTokenAtomically, validateRedeemToken } from "@/lib/redeem";
import type { OrderDelivery } from "@/types/store";

type RedeemProductRow = {
  id: string;
  name: string;
  product_type: string;
  digital_file_link: string | null;
  digital_file_url: string | null;
  digital_delivery_note: string | null;
  delivery_file_name: string | null;
  delivery_file_content: string | null;
};

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`redeem-claim:${ip}`, 10, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Terlalu banyak percobaan redeem. Coba lagi dalam ${rl.retryAfterSec} detik.` },
      { status: 429 },
    );
  }

  const { token } = (await request.json().catch(() => ({}))) as { token?: string };
  if (!token) return NextResponse.json({ ok: false, error: "Token wajib diisi" }, { status: 400 });

  const validated = await validateRedeemToken(token);
  if (!validated.ok) return NextResponse.json(validated, { status: 400 });

  const [order, products, deliveryRows] = await Promise.all([
    queryOne<{ order_number: string; payment_status: string; order_status: string }>(
      `select order_number, payment_status, order_status from orders where id = $1 limit 1`,
      [validated.token.order_id],
    ),
    query<RedeemProductRow>(
      `select
         p.id, p.name, p.product_type, p.digital_file_link, p.digital_file_url,
         p.digital_delivery_note, p.delivery_file_name, p.delivery_file_content
       from order_items oi
       join products p on p.id = oi.product_id
       where oi.order_id = $1 and p.product_type = 'digital'`,
      [validated.token.order_id],
    ),
    query<Record<string, unknown>>(
      `select * from order_deliveries where order_id = $1 order by delivered_at asc`,
      [validated.token.order_id],
    ),
  ]);

  if (
    !order ||
    order.payment_status !== "paid" ||
    !["approved", "completed"].includes(order.order_status)
  ) {
    return NextResponse.json(
      { ok: false, error: "Order belum lunas atau belum disetujui admin." },
      { status: 403 },
    );
  }

  const deliveries: OrderDelivery[] = deliveryRows.map((d) => ({
    id: String(d.id),
    order_id: String(d.order_id),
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

  if (!products.length && !deliveries.length) {
    return NextResponse.json({ ok: false, error: "Order tidak memiliki produk digital." }, { status: 400 });
  }

  // Atomically claim token BEFORE releasing credentials (prevents concurrent double-claim race)
  const claimed = await claimTokenAtomically(validated.token.id);
  if (!claimed) {
    return NextResponse.json(
      { ok: false, error: "Token sudah digunakan." },
      { status: 409 },
    );
  }

  await query(
    `insert into redeem_access_logs (
       token_id, order_id, customer_phone, customer_email, ip_address, user_agent
     ) values ($1, $2, $3, $4, $5, $6)`,
    [
      validated.token.id,
      validated.token.order_id,
      validated.token.customer_phone,
      validated.token.customer_email,
      ip,
      request.headers.get("user-agent"),
    ],
  );

  return NextResponse.json({
    ok: true,
    order_number: order.order_number,
    products: products.map((product) => ({
      name: product.name,
      digital_file_url: product.digital_file_url || product.digital_file_link,
      digital_delivery_note: product.digital_delivery_note,
      delivery_file_name: product.delivery_file_name,
      delivery_file_content: product.delivery_file_content,
    })),
    deliveries,
  });
}
