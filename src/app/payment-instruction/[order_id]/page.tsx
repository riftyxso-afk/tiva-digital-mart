import Image from "next/image";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { formatRupiah, paymentStatusLabel } from "@/lib/format";
import { getOrder } from "@/lib/actions/store";
import { getSiteSettings } from "@/lib/settings";
import { createAdminPaymentConfirmationMessage, whatsappUrl } from "@/lib/whatsapp";

export default async function PaymentInstructionPage({ params }: { params: Promise<{ order_id: string }> }) {
  const { order_id } = await params;
  const order = await getOrder(order_id);
  const paymentSettings = await getSiteSettings();
  if (!order) return <div className="p-10 text-[#1B1B1B]">Order tidak ditemukan.</div>;
  const message = createAdminPaymentConfirmationMessage(order);

  return (
    <section className="section-shell py-8">
      <div className="market-card tdm-fade-up rounded-lg bg-white p-6">
        <p className="text-sm font-bold text-[#307FE2]">Nomor Order: {order.order_number}</p>
        <h1 className="mt-2 text-3xl font-black text-[#1B1B1B]">Selesaikan Pembayaran</h1>
        <p className="mt-2 text-[#474747]">Ikuti instruksi ini, lalu kirim bukti pembayaran ke WhatsApp admin.</p>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="market-card rounded-lg bg-white p-6">
          <h2 className="text-xl font-black text-[#1B1B1B]">Instruksi Pembayaran</h2>
          <ol className="mt-4 grid gap-3 text-[#474747]">
            {["Scan QRIS atau transfer ke rekening/e-wallet admin.", "Bayar sesuai total pembayaran.", "Screenshot bukti pembayaran.", "Klik tombol WhatsApp di bawah.", "Kirim bukti pembayaran di chat.", "Tunggu admin approve, lalu redeem token di website."].map((step, index) => <li key={step} className="flex gap-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#307FE2] text-sm font-bold text-white">{index + 1}</span><span>{step}</span></li>)}
          </ol>

          <div className="mt-5 rounded-lg bg-[#FFF7ED] p-4 text-sm text-[#9A3412]"><p className="font-bold">Peringatan redeem</p><p className="mt-1">Setelah admin approve, token redeem hanya bisa dipakai 1x dan berlaku 14 hari. Simpan token baik-baik dan jangan dibagikan.</p></div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {paymentSettings.qrisImageUrl && <div className="rounded-lg border border-[#E5E7EB] p-4"><p className="mb-3 font-bold text-[#1B1B1B]">QRIS</p><Image src={paymentSettings.qrisImageUrl} alt="QRIS pembayaran" width={420} height={420} unoptimized className="w-full rounded" /></div>}
            <div className="rounded-lg bg-[#EAF2FC] p-4 text-[#1B1B1B]"><p className="font-bold">Transfer Bank</p><p className="mt-2">Bank: {paymentSettings.bankName || "Belum diatur"}</p><p>No Rekening: {paymentSettings.accountNumber || "Belum diatur"}</p><p>Atas Nama: {paymentSettings.accountName || "Belum diatur"}</p></div>
            <div className="rounded-lg bg-[#EAF2FC] p-4 text-[#1B1B1B]"><p className="font-bold">E-Wallet</p><p className="mt-2">Nama: {paymentSettings.ewalletName || "Belum diatur"}</p><p>Nomor: {paymentSettings.ewalletNumber || "Belum diatur"}</p></div>
          </div>
        </div>

        <aside className="market-card tdm-slide-in h-fit rounded-lg bg-white p-6">
          <h2 className="text-xl font-black text-[#1B1B1B]">Ringkasan</h2>
          <div className="mt-4 grid gap-3 text-[#474747]"><p>Nama: {order.customer_name}</p><p>Status: {paymentStatusLabel[order.payment_status]}</p><p>Metode: {order.payment_method}</p><p className="border-t border-[#E5E7EB] pt-3 text-2xl font-black text-[#F46200]">{formatRupiah(order.total)}</p></div>
          <a href={whatsappUrl(message, paymentSettings.adminWhatsApp)} target="_blank" className="pressable mt-6 flex min-h-11 items-center justify-center rounded-lg bg-[#25D366] px-5 py-3 font-bold text-white"><MessageCircle className="mr-2" size={18} /> Kirim Bukti Pembayaran ke WhatsApp</a>
          <Link href={`/order/${order.id}`} className="mt-3 flex min-h-11 items-center justify-center rounded-lg bg-[#307FE2] px-5 py-3 font-bold text-white">Cek Status Pesanan</Link>
          <Link href="/products" className="mt-3 flex min-h-11 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-5 py-3 font-bold text-[#307FE2]">Kembali Belanja</Link>
        </aside>
      </div>
    </section>
  );
}
