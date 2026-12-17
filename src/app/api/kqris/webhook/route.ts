import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { getKqrisConfig, type KqrisWebhookPayload, verifyKqrisSignature } from "@/lib/kqris";
import { applyKqrisPaid } from "@/lib/kqris-payments";

export const dynamic = "force-dynamic";

// KQRIS retries non-2xx responses (immediately, +30s, +60s) and reuses x-karuhun-delivery across retries.
// So: 2xx once handled or permanently unprocessable, 5xx only when a retry could succeed.
export async function POST(request: Request) {
  const rawBody = await request.text();

  const config = await getKqrisConfig();
  if (!config?.webhookSecret) {
    console.error("[kqris] webhook received but KQRIS_WEBHOOK_SECRET is not configured");
    return NextResponse.json({ message: "Webhook not configured" }, { status: 503 });
  }

  if (!verifyKqrisSignature(rawBody, request.headers.get("x-karuhun-signature"), config.webhookSecret)) {
    return NextResponse.json({ message: "Invalid signature" }, { status: 401 });
  }

  let payload: KqrisWebhookPayload;
  try {
    payload = JSON.parse(rawBody) as KqrisWebhookPayload;
  } catch {
    return NextResponse.json({ message: "Invalid JSON" }, { status: 400 });
  }

  const event = request.headers.get("x-karuhun-event") || payload.event;
  if (event !== "payment.success") {
    return NextResponse.json({ ok: true, ignored: event ?? "unknown" });
  }
  if (!payload.token || typeof payload.token !== "string") {
    return NextResponse.json({ message: "Missing token" }, { status: 400 });
  }

  const deliveryId = request.headers.get("x-karuhun-delivery")?.trim().slice(0, 128) || null;
  if (deliveryId) {
    await query(
      `insert into kqris_webhook_deliveries (delivery_id, token, payload)
       values ($1, $2, $3::jsonb)
       on conflict (delivery_id) do nothing`,
      [deliveryId, payload.token, rawBody],
    );
    const seen = await queryOne<{ processed_at: Date | null; result: string }>(
      `select processed_at, result from kqris_webhook_deliveries where delivery_id = $1`,
      [deliveryId],
    );
    if (seen?.processed_at) {
      return NextResponse.json({ ok: true, duplicate: true, result: seen.result });
    }
  }

  let result: Awaited<ReturnType<typeof applyKqrisPaid>>;
  try {
    result = await applyKqrisPaid({
      token: payload.token,
      totalAmount: Number(payload.total_amount),
      issuer: payload.issuer ?? null,
      transactionId: payload.transaction_id ?? null,
      paidAt: payload.paid_at ?? null,
    });
  } catch (error) {
    console.error("[kqris] webhook processing failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ message: "Processing failed" }, { status: 500 });
  }

  const resultLabel = result.ok ? (result.alreadyPaid ? "already_paid" : "fulfilled") : result.reason;
  if (deliveryId) {
    await query(
      `update kqris_webhook_deliveries
       set result = $2, processed_at = now(), order_id = $3
       where delivery_id = $1`,
      [deliveryId, resultLabel, result.ok ? result.orderId : null],
    ).catch(() => {});
  }

  if (result.ok) {
    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/crm");
    revalidatePath(`/order/${result.orderId}`);
  } else {
    console.error("[kqris] webhook not applied:", resultLabel, "token", payload.token);
  }

  // Unknown token / amount mismatch / cancelled order will not fix themselves on retry: acknowledge.
  return NextResponse.json({ ok: result.ok, result: resultLabel });
}
