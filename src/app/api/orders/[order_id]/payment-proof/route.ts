import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { isUuid, queryOne, toIsoString } from "@/lib/db";
import { imageFileToDataUrl } from "@/lib/image";
import { canAccessOrderSecrets } from "@/lib/order-access";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ order_id: string }> },
) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`payment-proof:${ip}`, 12, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, error: `Terlalu banyak unggahan. Coba lagi dalam ${rl.retryAfterSec} detik.` },
        { status: 429 },
      );
    }

    const { order_id } = await params;
    if (!isUuid(order_id)) {
      return NextResponse.json({ ok: false, error: "ID pesanan tidak valid." }, { status: 400 });
    }

    const order = await queryOne<{
      id: string;
      user_id: string | null;
      order_status: string;
      payment_status: string;
    }>(
      `select id, user_id, order_status, payment_status from orders where id = $1 limit 1`,
      [order_id],
    );

    if (!order) {
      return NextResponse.json({ ok: false, error: "Pesanan tidak ditemukan." }, { status: 404 });
    }

    const authorized = await canAccessOrderSecrets(order);
    if (!authorized) {
      return NextResponse.json(
        {
          ok: false,
          error: "Verifikasi kepemilikan pesanan terlebih dahulu di halaman Status Pesanan sebelum mengunggah bukti.",
        },
        { status: 403 },
      );
    }

    if (
      order.payment_status === "paid" ||
      order.order_status === "completed" ||
      order.order_status === "cancelled"
    ) {
      return NextResponse.json(
        { ok: false, error: "Pesanan ini sudah tidak menerima unggahan bukti transfer." },
        { status: 400 },
      );
    }

    const formData = await request.formData();
    const proofFile = formData.get("proof_file");
    const proofNote = String(formData.get("proof_note") ?? "").trim().slice(0, 300) || null;

    if (!(proofFile instanceof File) || proofFile.size === 0) {
      return NextResponse.json(
        { ok: false, error: "Pilih file gambar screenshot bukti transfer terlebih dahulu." },
        { status: 400 },
      );
    }

    const proofDataUrl = await imageFileToDataUrl(proofFile, 3 * 1024 * 1024);

    const updated = await queryOne<{
      id: string;
      order_status: string;
      payment_proof_url: string;
      payment_proof_note: string | null;
      payment_proof_submitted_at: Date | string;
    }>(
      `update orders
       set payment_proof_url = $1,
           payment_proof_note = $2,
           payment_proof_submitted_at = now(),
           order_status = 'waiting_verification'
       where id = $3 and payment_status <> 'paid'
       returning id, order_status, payment_proof_url, payment_proof_note, payment_proof_submitted_at`,
      [proofDataUrl, proofNote, order.id],
    );

    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath(`/order/${order.id}`);
    revalidatePath(`/payment-instruction/${order.id}`);

    return NextResponse.json({
      ok: true,
      order_status: updated?.order_status ?? "waiting_verification",
      payment_proof_url: updated?.payment_proof_url ?? proofDataUrl,
      payment_proof_note: updated?.payment_proof_note ?? proofNote,
      payment_proof_submitted_at: toIsoString(updated?.payment_proof_submitted_at),
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Gagal mengunggah bukti transfer." },
      { status: 500 },
    );
  }
}
