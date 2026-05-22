"use client";

import { useState, useTransition } from "react";
import { useCart } from "@/components/cart/cart-provider";
import { createOrderAction } from "@/lib/actions/store";
import { formatRupiah } from "@/lib/format";

const payments = ["QRIS", "Transfer Bank", "DANA", "OVO", "GoPay", "ShopeePay"];
const shipping = [["digital", "Produk digital / tanpa ongkir"], ["regular", "Reguler"], ["express", "Express"]];
const fields = [["customer_name", "Nama lengkap"], ["customer_phone", "Nomor WhatsApp"], ["customer_email", "Email"], ["address", "Alamat lengkap"], ["province", "Provinsi"], ["city", "Kota/Kabupaten"], ["district", "Kecamatan"], ["postal_code", "Kode pos"], ["note", "Catatan pesanan"]];

export default function CheckoutPage() {
  const { items, subtotal } = useCart();
  const [error, setError] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [isPending, startTransition] = useTransition();
  const hasPhysical = items.some((item) => item.product_type === "physical");
  const shippingCost = hasPhysical ? 15000 : 0;
  const adminFee = 1000;
  const promoActive = promoCode.trim().toUpperCase() === "SHARETIVA50";
  const discount = promoActive ? Math.floor(subtotal * 0.5) : 0;
  const total = subtotal - discount + shippingCost + adminFee;

  async function submit(formData: FormData) {
    setError("");
    const form = Object.fromEntries(formData.entries());
    startTransition(async () => {
      const result = await createOrderAction({ form, items });
      if (result?.error) setError(result.error);
    });
  }

  return (
    <section className="section-shell py-8">
      <h1 className="text-3xl font-black text-[#1B1B1B]">Checkout</h1>
      <p className="mt-2 text-[#474747]">Setelah pesanan dibuat, admin akan mengirim instruksi pembayaran melalui WhatsApp.</p>
      <form action={submit} className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="market-card tdm-fade-up grid gap-4 rounded-lg bg-white p-6 md:grid-cols-2">
          {fields.map(([name, label]) => <label key={name} className={name === "address" || name === "note" ? "grid gap-1 text-xs text-[#474747] md:col-span-2" : "grid gap-1 text-xs text-[#474747]"}>{label}<input name={name} placeholder={label} className="input" required={!['customer_email','note'].includes(name)} /></label>)}
          <label className="grid gap-1 text-xs text-[#474747]">Metode pengiriman<select name="shipping_method" className="input" defaultValue={hasPhysical ? "regular" : "digital"}>{shipping.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className="grid gap-1 text-xs text-[#474747]">Metode pembayaran<select name="payment_method" className="input" defaultValue="QRIS">{payments.map((payment) => <option key={payment} value={payment.toLowerCase().replaceAll(" ", "_")}>{payment}</option>)}</select></label>
          <label className="grid gap-1 text-xs text-[#474747] md:col-span-2">Kode promo<input name="promo_code" value={promoCode} onChange={(event) => setPromoCode(event.target.value.toUpperCase())} placeholder="SHARETIVA50" className="input font-mono" /></label>
          {promoActive && <><label className="grid gap-1 text-xs text-[#474747] md:col-span-2">Upload bukti share<input name="share_proof_file" type="file" accept="image/*" className="input" required /></label><label className="grid gap-1 text-xs text-[#474747] md:col-span-2">Link/catatan proof<input name="share_proof_text" placeholder="Contoh: link story/post atau username" className="input" /></label></>}
          <div className="rounded-lg bg-[#EAF2FC] p-4 text-sm text-[#215EA9] md:col-span-2"><p className="font-bold">Promo Share Tiva Mart</p><p>Share Tiva Digital Mart ke social media, upload screenshot proof, lalu gunakan kode <b>SHARETIVA50</b> untuk diskon 50%.</p></div>
          {error && <p className="tdm-shake rounded bg-[#E42B2B]/10 p-3 text-[#E42B2B] md:col-span-2">{error}</p>}
        </div>
        <aside className="market-card tdm-slide-in h-fit rounded-lg bg-white p-6">
          <h2 className="text-xl font-black text-[#1B1B1B]">Order Summary</h2>
          <div className="mt-4 grid gap-3">{items.map((item) => <p key={item.id} className="flex justify-between gap-3 text-sm text-[#474747]"><span>{item.name} x{item.quantity}</span><span>{formatRupiah(item.price * item.quantity)}</span></p>)}</div>
          <div className="mt-4 grid gap-3 border-t border-[#E5E7EB] pt-4 text-[#474747]"><p className="flex justify-between"><span>Subtotal</span><span>{formatRupiah(subtotal)}</span></p>{promoActive && <p className="flex justify-between text-[#307FE2]"><span>Promo SHARETIVA50</span><span>-{formatRupiah(discount)}</span></p>}<p className="flex justify-between"><span>Ongkir</span><span>{formatRupiah(shippingCost)}</span></p><p className="flex justify-between"><span>Biaya admin</span><span>{formatRupiah(adminFee)}</span></p><p className="flex justify-between text-lg font-black text-[#1B1B1B]"><span>Total</span><span className="text-[#F46200]">{formatRupiah(total)}</span></p></div>
          <button disabled={!items.length || isPending} className={`pressable mt-6 w-full min-h-11 rounded-lg bg-[#307FE2] px-5 py-3 font-bold text-white hover:bg-[#2C77D2] disabled:opacity-50 ${isPending ? "tdm-pulse-soft" : ""}`}>{isPending ? "Membuat pesanan..." : "Buat Pesanan"}</button>
        </aside>
      </form>
    </section>
  );
}
