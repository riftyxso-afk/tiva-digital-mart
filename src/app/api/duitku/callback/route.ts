import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import {
  mapDuitkuPaymentStatus,
  type DuitkuCallbackPayload,
  verifyDuitkuCallback,
} from "@/lib/duitku";

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? ((await request.json().catch(() => ({}))) as DuitkuCallbackPayload)
    : (Object.fromEntries((await request.formData()).entries()) as DuitkuCallbackPayload);

  if (!verifyDuitkuCallback(payload)) {
    return NextResponse.json({ message: "Invalid signature" }, { status: 401 });
  }

  if (!payload.merchantOrderId) {
    return NextResponse.json({ message: "Missing merchantOrderId" }, { status: 400 });
  }

  const existing = await queryOne<{ id: string; total: number; payment_status: string }>(
    `select id, total, payment_status from orders where order_number = $1 limit 1`,
    [payload.merchantOrderId],
  );
  if (!existing) {
    return NextResponse.json({ message: "Order not found" }, { status: 404 });
  }

  // Strictly prevent underpayment / Rp 1 tampering attacks
  const reportedAmount = Math.round(Number(payload.amount ?? 0));
  if (!Number.isFinite(reportedAmount) || reportedAmount < Number(existing.total)) {
    return NextResponse.json({ message: "Amount mismatch" }, { status: 400 });
  }

  const paymentStatus = mapDuitkuPaymentStatus(payload.resultCode);
  try {
    await query(
      `update orders
       set payment_status = $1,
           order_status = case
             when $1 = 'paid' and order_status in ('pending', 'waiting_payment', 'waiting_verification') then 'processing'
             else order_status
           end,
           duitku_reference = $2,
           duitku_raw_response = $3::jsonb,
           paid_at = case when $1 = 'paid' then coalesce(paid_at, now()) else paid_at end
       where id = $4`,
      [
        paymentStatus,
        payload.reference ?? null,
        JSON.stringify(payload),
        existing.id,
      ],
    );
  } catch (error) {
    return NextResponse.json(
      { message: error instanceof Error ? error.message : "Database error" },
      { status: 500 },
    );
  }

  return NextResponse.json({ message: "OK" });
}
