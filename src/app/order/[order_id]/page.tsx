import { LiveOrderStatus } from "@/components/order/live-order-status";
import { formatRupiah } from "@/lib/format";
import { getOrder } from "@/lib/actions/store";

export default async function OrderStatusPage({ params }: { params: Promise<{ order_id: string }> }) {
  const { order_id } = await params;
  const order = await getOrder(order_id);
  if (!order) return <div className="p-10 text-[#1B1B1B]">Order tidak ditemukan.</div>;
  const timeline = ["Pesanan dibuat", "Menunggu pembayaran", "Approved", "Redeem", "Selesai"];

  return (
    <section className="section-shell py-8">
      <h1 className="text-3xl font-black text-[#1B1B1B]">Status Pesanan</h1>
      <LiveOrderStatus initialOrder={{ id: order.id, order_number: order.order_number, payment_status: order.payment_status, order_status: order.order_status, redeem_tokens: order.redeem_tokens ?? [] }} />
      <div className="mt-5 grid gap-3 md:grid-cols-5">{timeline.map((step, index) => <div key={step} className="market-card tdm-fade-up rounded-lg bg-white p-4 text-sm text-[#1B1B1B]" style={{ animationDelay: `${index * 45}ms` }}><div className={`mb-2 h-3 w-3 rounded-full ${index <= 1 || order.payment_status === "paid" ? "tdm-pulse-soft bg-[#307FE2]" : "bg-[#E5E7EB]"}`} />{step}</div>)}</div>
      <div className="mt-5 grid gap-6 lg:grid-cols-2"><div className="market-card tdm-fade-up rounded-lg bg-white p-6"><h2 className="text-xl font-black text-[#1B1B1B]">Produk</h2>{order.order_items?.map((item) => <p key={item.id} className="mt-3 flex justify-between text-[#474747]"><span>{item.product_name} x{item.quantity}</span><span>{formatRupiah(item.price * item.quantity)}</span></p>)}<p className="mt-4 border-t border-[#E5E7EB] pt-4 font-black text-[#F46200]">Total: {formatRupiah(order.total)}</p></div><div className="market-card tdm-slide-in rounded-lg bg-white p-6"><h2 className="text-xl font-black text-[#1B1B1B]">Alamat</h2><p className="mt-3 text-[#474747]">{order.customer_name} - {order.customer_phone}</p><p className="text-[#474747]">{order.address}, {order.district}, {order.city}, {order.province} {order.postal_code}</p><p className="mt-3 text-[#474747]">Nomor resi: {order.tracking_number ?? "Belum tersedia"}</p></div></div>
    </section>
  );
}
