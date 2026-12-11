import { NextResponse } from "next/server";
import { isUuid, queryOne } from "@/lib/db";
import {
  grantOrderAccessCookie,
  normalizePhoneForMatch,
  safeTextEqual,
} from "@/lib/order-access";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ order_id: string }> },
) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`order-verify:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Terlalu banyak percobaan. Coba lagi dalam ${rl.retryAfterSec} detik.` },
      { status: 429 },
    );
  }

  const { order_id } = await params;
  if (!isUuid(order_id)) {
    return NextResponse.json({ ok: false, error: "ID pesanan tidak valid." }, { status: 400 });
  }

  const body = (await request.json().catch(() => ({}))) as { contact?: string };
  const contact = String(body.contact ?? "").trim();
  if (contact.length < 5) {
    return NextResponse.json(
      { ok: false, error: "Masukkan email atau nomor WhatsApp yang dipakai saat checkout." },
      { status: 400 },
    );
  }

  const order = await queryOne<{
    id: string;
    customer_phone: string;
    customer_email: string | null;
  }>(
    `select id, customer_phone, customer_email from orders where id = $1 limit 1`,
    [order_id],
  );

  if (!order) {
    return NextResponse.json({ ok: false, error: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  const emailMatch = Boolean(order.customer_email) && safeTextEqual(contact, order.customer_email ?? "");
  const inputPhone = normalizePhoneForMatch(contact);
  const orderPhone = normalizePhoneForMatch(order.customer_phone);
  const phoneMatch = inputPhone.length >= 9 && safeTextEqual(inputPhone, orderPhone);

  if (!emailMatch && !phoneMatch) {
    return NextResponse.json(
      { ok: false, error: "Email atau nomor WhatsApp tidak cocok dengan pesanan ini." },
      { status: 403 },
    );
  }

  await grantOrderAccessCookie(order.id);
  return NextResponse.json({ ok: true });
}
