import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { formatRupiah, paymentStatusLabel } from "@/lib/format";
import { getOrder } from "@/lib/actions/store";
import { whatsappUrl } from "@/lib/whatsapp";

export default async function OrderSuccessPage({ params }: { params: Promise<{ order_id: string }> }) {
  const { order_id } = await params;
  const order = await getOrder(order_id);
  if (!order) return <div className="p-10 text-[#1B1B1B]">Order tidak ditemukan.</div>;
  const wa = whatsappUrl(`Halo admin Tiva Digital Mart, saya sudah membuat pesanan dengan nomor order: ${order.order_number}`);

  return (
    <section className="section-shell max-w-4xl py-12">
      <div className="market-card tdm-fade-up rounded-lg bg-white p-8 text-center"><CheckCircle2 className="tdm-check-pop mx-auto text-[#307FE2]" size={64} /><h1 className="mt-4 text-3xl font-black text-[#1B1B1B]">Pesanan Berhasil Dibuat</h1><p className="mt-2 text-[#474747]">Nomor order: {order.order_number}</p><p className="mt-2 font-bold text-[#F46200]">Status pembayaran: {paymentStatusLabel[order.payment_status]}</p></div>
      <div className="market-card tdm-fade-up mt-5 rounded-lg bg-white p-6"><h2 className="text-xl font-black text-[#1B1B1B]">Detail Pesanan</h2>{order.order_items?.map((item) => <p key={item.id} className="mt-3 flex justify-between text-[#474747]"><span>{item.product_name} x{item.quantity}</span><span>{formatRupiah(item.price * item.quantity)}</span></p>)}<p className="mt-4 flex justify-between border-t border-[#E5E7EB] pt-4 text-lg font-black text-[#1B1B1B]"><span>Total pembayaran</span><span className="text-[#F46200]">{formatRupiah(order.total)}</span></p><p className="mt-4 text-[#474747]">Customer: {order.customer_name} ({order.customer_phone})</p><p className="text-[#474747]">Alamat: {order.address}, {order.district}, {order.city}, {order.province} {order.postal_code}</p><p className="mt-4 rounded-lg bg-[#EAF2FC] p-4 text-[#215EA9]">Admin Tiva Digital Mart akan menghubungi kamu melalui WhatsApp untuk proses pembayaran.</p></div>
      <div className="mt-5 flex flex-wrap gap-3">{order.duitku_payment_url && order.payment_status === "pending" && <a href={order.duitku_payment_url} className="pressable min-h-11 rounded-lg bg-[#F46200] px-5 py-3 font-bold text-white">Bayar via Duitku</a>}<a href={wa} target="_blank" className="pressable min-h-11 rounded-lg bg-[#25D366] px-5 py-3 font-bold text-white">Chat Admin via WhatsApp</a><Link href={`/order/${order.id}`} className="pressable min-h-11 rounded-lg bg-[#307FE2] px-5 py-3 font-bold text-white">Cek Status Pesanan</Link><Link href="/products" className="pressable min-h-11 rounded-lg border border-[#E5E7EB] bg-white px-5 py-3 font-bold text-[#307FE2]">Kembali Belanja</Link></div>
    </section>
  );
}
