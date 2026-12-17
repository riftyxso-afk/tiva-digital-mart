import { NextResponse } from "next/server";
import { isUuid, queryOne } from "@/lib/db";
import { ensureKqrisPayment, getLatestKqrisPayment, syncKqrisPayment } from "@/lib/kqris-payments";
import { canAccessOrderSecrets } from "@/lib/order-access";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ order_id: string }> };

async function authorize(orderId: string) {
  if (!isUuid(orderId)) return null;
  const order = await queryOne<{ id: string; user_id: string | null; payment_status: string; order_status: string }>(
    `select id, user_id, payment_status, order_status from orders where id = $1 limit 1`,
    [orderId],
  );
  if (!order) return null;
  return (await canAccessOrderSecrets(order)) ? order : null;
}

/** Current QRIS + payment status. Polled by the payment page; checks KQRIS at most every 4s per order. */
export async function GET(request: Request, { params }: Params) {
  const { order_id } = await params;
  const order = await authorize(order_id);
  if (!order) return NextResponse.json({ error: "Order tidak ditemukan" }, { status: 404 });

  const ipLimit = checkRateLimit(`kqris-poll:${getClientIp(request)}`, 60, 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json({ error: "Terlalu sering. Coba lagi sebentar." }, { status: 429 });
  }

  if (order.payment_status === "paid") {
    return NextResponse.json({ status: "paid", payment: await getLatestKqrisPayment(order.id) });
  }

  const orderLimit = checkRateLimit(`kqris-check:${order.id}`, 1, 4_000);
  if (!orderLimit.allowed) {
    const payment = await getLatestKqrisPayment(order.id);
    return NextResponse.json({ status: payment?.status ?? "none", payment });
  }

  const synced = await syncKqrisPayment(order.id);
  return NextResponse.json(synced);
}

/** Creates a fresh QRIS when there is none or the last one expired (costs the merchant one QRIS fee). */
export async function POST(request: Request, { params }: Params) {
  const { order_id } = await params;
  const order = await authorize(order_id);
  if (!order) return NextResponse.json({ error: "Order tidak ditemukan" }, { status: 404 });

  const limit = checkRateLimit(`kqris-create:${getClientIp(request)}`, 6, 10 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Terlalu banyak permintaan QRIS. Coba lagi dalam ${limit.retryAfterSec} detik.` },
      { status: 429 },
    );
  }

  const result = await ensureKqrisPayment(order.id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });
  return NextResponse.json({ status: result.payment.status, payment: result.payment, created: result.created });
}
