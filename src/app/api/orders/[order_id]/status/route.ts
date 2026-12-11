import { NextResponse } from "next/server";
import { isUuid } from "@/lib/db";
import { canAccessOrderSecrets } from "@/lib/order-access";
import { getOrder } from "@/lib/store-queries";

export async function GET(_: Request, { params }: { params: Promise<{ order_id: string }> }) {
  const { order_id } = await params;
  if (!isUuid(order_id)) {
    return NextResponse.json({ error: "Order tidak ditemukan" }, { status: 404 });
  }

  const order = await getOrder(order_id);
  if (!order) return NextResponse.json({ error: "Order tidak ditemukan" }, { status: 404 });

  const authorized = await canAccessOrderSecrets(order);
  const unlocked =
    authorized &&
    order.payment_status === "paid" &&
    (order.order_status === "approved" || order.order_status === "completed");

  return NextResponse.json({
    id: order.id,
    order_number: order.order_number,
    payment_status: order.payment_status,
    order_status: order.order_status,
    authorized,
    has_payment_proof: Boolean(order.payment_proof_url),
    payment_proof_url: authorized ? order.payment_proof_url : null,
    redeem_tokens: unlocked ? (order.redeem_tokens ?? []) : [],
    order_deliveries: unlocked ? (order.order_deliveries ?? []) : [],
  });
}
