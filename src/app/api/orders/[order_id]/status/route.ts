import { NextResponse } from "next/server";
import { getOrder } from "@/lib/actions/store";

export async function GET(_: Request, { params }: { params: Promise<{ order_id: string }> }) {
  const { order_id } = await params;
  const order = await getOrder(order_id);
  if (!order) return NextResponse.json({ error: "Order tidak ditemukan" }, { status: 404 });
  return NextResponse.json({
    id: order.id,
    order_number: order.order_number,
    payment_status: order.payment_status,
    order_status: order.order_status,
    redeem_tokens: order.redeem_tokens ?? [],
  });
}
