import Link from "next/link";
import { MessageCircle, ShieldAlert, ShieldCheck } from "lucide-react";
import { KqrisPaymentPanel } from "@/components/order/kqris-payment-panel";
import { PaymentProofUploader } from "@/components/order/payment-proof-uploader";
import {
  ensureKqrisPayment,
  getLatestKqrisPayment,
  isKqrisEnabled,
  type KqrisPaymentView,
  syncKqrisPayment,
} from "@/lib/kqris-payments";
import { canAccessOrderSecrets } from "@/lib/order-access";
import { getOrder } from "@/lib/store-queries";
import { formatRupiah, orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from "@/lib/format";
import { getSiteSettings } from "@/lib/settings";
import { createAdminPaymentConfirmationMessage, whatsappUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function PaymentInstructionPage({ params }: { params: Promise<{ order_id: string }> }) {
  const { order_id } = await params;
  const [order, paymentSettings] = await Promise.all([getOrder(order_id), getSiteSettings()]);

  if (!order) {
    return (
      <section className="section-shell max-w-2xl py-16 text-center">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10">
          <h1 className="text-xl font-extrabold text-[#1B1C1C]">Order tidak ditemukan</h1>
        </div>
      </section>
    );
  }

  const authorized = await canAccessOrderSecrets(order);
  const message = createAdminPaymentConfirmationMessage(order);

  // Dynamic QRIS via KQRIS: only for QRIS orders that are still unpaid, and only for the order's owner,
  // so bots or strangers opening the link never spend a QRIS fee.
  const useKqris =
    authorized &&
    order.payment_method === "qris" &&
    order.payment_status !== "paid" &&
    !["cancelled", "payment_rejected"].includes(order.order_status) &&
    (await isKqrisEnabled());

  let kqrisPayment: KqrisPaymentView | null = null;
  let kqrisError: string | null = null;
  if (useKqris) {
    const latest = await getLatestKqrisPayment(order.id);
    if (latest?.status === "paid") {
      kqrisPayment = (await syncKqrisPayment(order.id)).payment ?? latest;
    } else if (latest && latest.status !== "pending") {
      kqrisPayment = latest;
    } else {
      const ensured = await ensureKqrisPayment(order.id);
      if (ensured.ok) kqrisPayment = ensured.payment;
      else kqrisError = ensured.error;
    }
  }

  return (
    <section className="section-shell py-6">
      <div className="tdm-fade-up rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <span className="inline-flex rounded-md bg-[#EEF1FD] px-2.5 py-0.5 font-mono text-xs font-bold text-[#1B2CC1]">
          Order #{order.order_number}
        </span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#1B1C1C]">Selesaikan Pembayaran</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          {useKqris
            ? "Scan QRIS di bawah dengan nominal yang tertera. Pembayaran terverifikasi otomatis, tanpa perlu unggah bukti."
            : "Bayar via QRIS atau transfer nomor GoPay / ShopeePay / DANA / OVO / Bank, lalu unggah screenshot bukti sudah transfer di bawah ini."}
        </p>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5">
          {useKqris ? (
            <>
              <KqrisPaymentPanel
                orderId={order.id}
                orderNumber={order.order_number}
                initialPayment={kqrisPayment}
                initialError={kqrisError}
              />
              <details className="group rounded-2xl border border-[#E5E7EB] bg-white">
                <summary className="cursor-pointer list-none px-5 py-4 text-sm font-bold text-[#1B1C1C] [&::-webkit-details-marker]:hidden">
                  Sudah bayar tapi belum terdeteksi? Bayar manual atau unggah bukti
                  <span className="ml-1 text-[#64748B] group-open:hidden">+</span>
                </summary>
                <div className="border-t border-[#F1F5F9] p-4">
                  <PaymentProofUploader
                    orderId={order.id}
                    orderNumber={order.order_number}
                    initialMethod={order.payment_method}
                    total={order.total}
                    settings={paymentSettings}
                    initialProofUrl={order.payment_proof_url}
                    initialProofNote={order.payment_proof_note}
                    initialSubmittedAt={order.payment_proof_submitted_at}
                  />
                </div>
              </details>
            </>
          ) : authorized ? (
            <PaymentProofUploader
              orderId={order.id}
              orderNumber={order.order_number}
              initialMethod={order.payment_method}
              total={order.total}
              settings={paymentSettings}
              initialProofUrl={order.payment_proof_url}
              initialProofNote={order.payment_proof_note}
              initialSubmittedAt={order.payment_proof_submitted_at}
            />
          ) : (
            <div className="rounded-2xl border border-[#D5DDFB] bg-[#F5F7FF] p-6">
              <div className="flex items-start gap-3">
                <ShieldCheck size={22} className="mt-0.5 shrink-0 text-[#1B2CC1]" />
                <div>
                  <h2 className="text-base font-extrabold text-[#1B1C1C]">Verifikasi Kepemilikan Pesanan</h2>
                  <p className="mt-1 text-xs leading-5 text-[#64748B]">
                    Untuk melindungi pesanan Anda, verifikasi dulu email atau nomor WhatsApp di halaman Status Pesanan
                    sebelum mengunggah atau melihat bukti transfer.
                  </p>
                  <Link
                    href={`/order/${order.id}`}
                    className="pressable mt-4 inline-flex h-10 items-center rounded-xl bg-[#1B2CC1] px-5 text-xs font-bold text-white hover:bg-[#142094]"
                  >
                    Verifikasi di Halaman Status Pesanan →
                  </Link>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-start gap-2.5 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs leading-5 text-[#92400E]">
            <ShieldAlert size={16} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">Catatan Redeem Token &amp; Pengiriman Akun</p>
              <p className="mt-0.5">
                Setelah pembayaran {useKqris ? "terverifikasi" : "disetujui admin"}, data akun (Email, Password, 2FA / file .txt) serta kode redeem akan
                otomatis muncul di halaman Status Pesanan.
              </p>
            </div>
          </div>
        </div>

        <aside className="tdm-slide-in h-fit rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:sticky lg:top-24">
          <h2 className="text-base font-extrabold text-[#1B1C1C]">Ringkasan Tagihan</h2>
          <div className="mt-4 space-y-2 text-sm text-[#64748B]">
            {authorized && (
              <p className="flex justify-between gap-2">
                <span>Pembeli</span>
                <b className="truncate text-[#1B1C1C]">{order.customer_phone}</b>
              </p>
            )}
            <p className="flex justify-between">
              <span>Pembayaran</span>
              <b className="text-[#B45309]">{paymentStatusLabel[order.payment_status] ?? order.payment_status}</b>
            </p>
            <p className="flex justify-between">
              <span>Status Order</span>
              <b className="text-[#1B2CC1]">{orderStatusLabel[order.order_status] ?? order.order_status}</b>
            </p>
            <p className="flex justify-between">
              <span>Metode</span>
              <b className="text-[#1B1C1C]">
                {paymentMethodLabel[order.payment_method] ?? order.payment_method.replaceAll("_", " ")}
              </b>
            </p>
            <p className="border-t border-[#F1F5F9] pt-3 text-2xl font-extrabold text-[#1B2CC1] tabular-nums">
              {formatRupiah(kqrisPayment?.status === "pending" ? kqrisPayment.amount : order.total)}
            </p>
            {kqrisPayment?.status === "pending" && kqrisPayment.unique_code > 0 && (
              <p className="text-[11px]">Termasuk kode unik QRIS {formatRupiah(kqrisPayment.unique_code)}</p>
            )}
          </div>

          <a
            href={whatsappUrl(message, paymentSettings.adminWhatsApp)}
            target="_blank"
            rel="noreferrer"
            className="pressable mt-6 flex h-11 items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 text-sm font-bold text-white hover:bg-[#15803D]"
          >
            <MessageCircle size={18} />
            <span>Konfirmasi via WhatsApp</span>
          </a>
          <Link
            href={`/order/${order.id}`}
            className="pressable mt-2.5 flex h-11 items-center justify-center rounded-xl bg-[#1B2CC1] px-5 text-sm font-bold text-white hover:bg-[#16239E]"
          >
            Cek Status &amp; Terima Produk
          </Link>
          <Link
            href="/products"
            className="pressable mt-2.5 flex h-11 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white px-5 text-sm font-bold text-[#1B1C1C] hover:bg-[#F8F9FC]"
          >
            Kembali Belanja
          </Link>
        </aside>
      </div>
    </section>
  );
}
