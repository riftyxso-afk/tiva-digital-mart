import { NextResponse } from "next/server";
import { mapDuitkuPaymentStatus, type DuitkuCallbackPayload, verifyDuitkuCallback } from "@/lib/duitku";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await request.json() as DuitkuCallbackPayload
    : Object.fromEntries((await request.formData()).entries()) as DuitkuCallbackPayload;

  if (!verifyDuitkuCallback(payload)) {
    return NextResponse.json({ message: "Invalid signature" }, { status: 401 });
  }

  if (!payload.merchantOrderId) {
    return NextResponse.json({ message: "Missing merchantOrderId" }, { status: 400 });
  }

  const paymentStatus = mapDuitkuPaymentStatus(payload.resultCode);
  const supabase = await createClient();
  const { error } = await supabase
    .from("orders")
    .update({
      payment_status: paymentStatus,
      order_status: paymentStatus === "paid" ? "processing" : "pending",
      duitku_reference: payload.reference ?? null,
      duitku_raw_response: payload,
      paid_at: paymentStatus === "paid" ? new Date().toISOString() : null,
    })
    .eq("order_number", payload.merchantOrderId);

  if (error) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }

  return NextResponse.json({ message: "OK" });
}
