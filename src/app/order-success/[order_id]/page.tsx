import Link from "next/link";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { canAccessOrderSecrets } from "@/lib/order-access";
import { getOrder } from "@/lib/store-queries";
import { formatRupiah, paymentStatusLabel } from "@/lib/format";
import { whatsappUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function OrderSuccessPage({ params }: { params: Promise<{ order_id: string }> }) {
  const { order_id } = await params;
  const order = await getOrder(order_id);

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

  const wa = whatsappUrl(
    `Halo admin Crestt Digital, saya sudah membuat pesanan dengan nomor order: ${order.order_number}`,
  );

  return (
    <section className="section-shell max-w-3xl py-10">
      <div className="tdm-fade-up rounded-2xl border border-[#E5E7EB] bg-white p-8 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ECFDF5] text-[#16A34A]">
          <CheckCircle2 className="tdm-check-pop" size={32} />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#1B1C1C]">Pesanan Berhasil Dibuat</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          Nomor Order: <b className="font-mono text-[#1B1C1C]">{order.order_number}</b>
        </p>
        <span className="mt-3 inline-flex rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 text-xs font-bold text-[#B45309]">
          Status: {paymentStatusLabel[order.payment_status] ?? order.payment_status}
        </span>
      </div>

      <div className="tdm-fade-up mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <h2 className="text-base font-extrabold text-[#1B1C1C]">Detail Pesanan</h2>
        <div className="mt-4 space-y-2.5 text-sm text-[#434653]">
          {order.order_items?.map((item) => (
            <p key={item.id} className="flex justify-between gap-3">
              <span>
                {item.product_name} ×{item.quantity}
              </span>
              <span className="font-semibold text-[#1B1C1C] tabular-nums">
                {formatRupiah(item.price * item.quantity)}
              </span>
            </p>
          ))}
        </div>

        <p className="mt-4 flex justify-between border-t border-[#F1F5F9] pt-4 text-base font-extrabold text-[#1B1C1C]">
          <span>Total Pembayaran</span>
          <span className="text-[#1B2CC1] tabular-nums">{formatRupiah(order.total)}</span>
        </p>

        {authorized && (
          <div className="mt-4 space-y-1 text-xs text-[#64748B]">
            <p>
              Pembeli: <b className="text-[#1B1C1C]">{order.customer_phone}</b>
              {order.customer_email ? ` · ${order.customer_email}` : ""}
            </p>
            {order.address && order.address !== "Pengiriman Digital" && order.address !== "-" && (
              <p>
                Alamat: {order.address}, {order.city}
              </p>
            )}
          </div>
        )}

        <div className="mt-4 rounded-xl border border-[#D5DDFB] bg-[#EEF1FD]/65 p-4 text-xs leading-5 text-[#1B2CC1]">
          Admin Crestt Digital akan membantu verifikasi pembayaran kamu melalui WhatsApp agar pesanan segera
          diproses.
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
        {authorized && order.duitku_payment_url && order.payment_status === "pending" && (
          <a
            href={order.duitku_payment_url}
            className="pressable inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#1B2CC1] px-5 text-sm font-bold text-white hover:bg-[#16239E] sm:w-auto"
          >
            Bayar via Duitku
          </a>
        )}
        <a
          href={wa}
          target="_blank"
          rel="noreferrer"
          className="pressable inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-5 text-sm font-bold text-white hover:bg-[#15803D] sm:w-auto"
        >
          <MessageCircle size={17} />
          <span>Chat Admin via WhatsApp</span>
        </a>
        <Link
          href={`/order/${order.id}`}
          className="pressable inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#1B2CC1] px-5 text-sm font-bold text-white hover:bg-[#16239E] sm:w-auto"
        >
          Cek Status Pesanan
        </Link>
        <Link
          href="/products"
          className="pressable inline-flex h-11 w-full items-center justify-center rounded-xl border border-[#E5E7EB] bg-white px-5 text-sm font-bold text-[#1B1C1C] hover:bg-[#F8F9FC] sm:w-auto"
        >
          Kembali Belanja
        </Link>
      </div>
    </section>
  );
}
