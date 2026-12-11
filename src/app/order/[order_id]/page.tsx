import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { LiveOrderStatus } from "@/components/order/live-order-status";
import { canAccessOrderSecrets } from "@/lib/order-access";
import { formatRupiah } from "@/lib/format";
import { getOrder } from "@/lib/store-queries";

export const dynamic = "force-dynamic";

function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 6) return "••••••";
  return `${digits.slice(0, 4)}••••${digits.slice(-3)}`;
}

export default async function OrderStatusPage({ params }: { params: Promise<{ order_id: string }> }) {
  const { order_id } = await params;
  const order = await getOrder(order_id);

  if (!order) {
    return (
      <section className="section-shell max-w-2xl py-16 text-center">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10">
          <h1 className="text-xl font-extrabold text-[#1B1C1C]">Order tidak ditemukan</h1>
          <p className="mt-2 text-sm text-[#64748B]">Periksa kembali link atau nomor pesanan Anda.</p>
          <Link
            href="/products"
            className="pressable mt-5 inline-flex h-10 items-center rounded-xl bg-[#1B2CC1] px-5 text-sm font-bold text-white"
          >
            Kembali ke Katalog
          </Link>
        </div>
      </section>
    );
  }

  const authorized = await canAccessOrderSecrets(order);
  const unlocked =
    authorized &&
    order.payment_status === "paid" &&
    (order.order_status === "approved" || order.order_status === "completed");

  const timeline = ["Pesanan dibuat", "Menunggu pembayaran", "Approved", "Redeem", "Selesai"];

  return (
    <section className="section-shell py-6">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-[#64748B]">
        <Link href="/" className="hover:text-[#1B2CC1]">
          Beranda
        </Link>
        <ChevronRight size={13} />
        <span className="font-semibold text-[#1B1C1C]">Status Pesanan</span>
      </nav>

      <h1 className="text-2xl font-extrabold tracking-tight text-[#1B1C1C]">Status Pesanan</h1>

      <LiveOrderStatus
        initialOrder={{
          id: order.id,
          order_number: order.order_number,
          payment_status: order.payment_status,
          order_status: order.order_status,
          authorized,
          has_payment_proof: Boolean(order.payment_proof_url),
          payment_proof_url: authorized ? order.payment_proof_url : null,
          redeem_tokens: unlocked ? (order.redeem_tokens ?? []) : [],
          order_deliveries: unlocked ? (order.order_deliveries ?? []) : [],
        }}
      />

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
        {timeline.map((step, index) => {
          const isActive = index <= 1 || order.payment_status === "paid";
          return (
            <div
              key={step}
              className="tdm-fade-up rounded-xl border border-[#E5E7EB] bg-white p-4 text-xs font-semibold text-[#1B1C1C]"
              style={{ animationDelay: `${index * 45}ms` }}
            >
              <div
                className={`mb-2 h-2.5 w-2.5 rounded-full ${
                  isActive ? "bg-[#1B2CC1]" : "bg-[#E2E8F0]"
                }`}
              />
              {step}
            </div>
          );
        })}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="tdm-fade-up rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
          <h2 className="text-base font-extrabold text-[#1B1C1C]">Rincian Produk</h2>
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
            <span>Total</span>
            <span className="text-[#1B2CC1] tabular-nums">{formatRupiah(order.total)}</span>
          </p>
        </div>

        <div className="tdm-slide-in rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
          <h2 className="text-base font-extrabold text-[#1B1C1C]">Data Pembeli &amp; Pengiriman</h2>
          <div className="mt-4 space-y-2 text-sm text-[#434653]">
            <p className="font-semibold text-[#1B1C1C]">
              {authorized
                ? `${order.customer_name} · ${order.customer_phone}`
                : `${maskPhone(order.customer_phone)}`}
            </p>
            {authorized && order.customer_email && (
              <p className="text-xs text-[#64748B]">{order.customer_email}</p>
            )}
            {authorized && order.address && order.address !== "Pengiriman Digital" && order.address !== "-" && (
              <p className="text-xs">
                {order.address}, {order.city}
              </p>
            )}
            <p className="pt-2 text-xs text-[#64748B]">
              Nomor resi: <b className="text-[#1B1C1C]">{order.tracking_number ?? "Pengiriman Digital Instan"}</b>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
