"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { formatRupiah } from "@/lib/format";

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const shipping = items.some((item) => item.product_type === "physical") ? 15000 : 0;
  const total = subtotal + shipping;

  if (!items.length) return <section className="section-shell max-w-3xl py-16 text-center"><div className="market-card tdm-fade-up rounded-lg bg-white p-10"><h1 className="text-3xl font-black text-[#1B1B1B]">Keranjang masih kosong</h1><p className="mt-3 text-[#474747]">Cari produk favorit kamu dulu.</p><Link href="/products" className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-[#307FE2] px-5 py-2 font-bold text-white">Belanja Sekarang</Link></div></section>;

  return (
    <section className="section-shell py-8">
      <h1 className="text-3xl font-black text-[#1B1B1B]">Keranjang</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-3">{items.map((item, index) => <div key={item.id} className="market-card tdm-fade-up flex gap-4 rounded-lg bg-white p-4" style={{ animationDelay: `${index * 35}ms` }}><div className="h-24 w-24 shrink-0 rounded bg-gradient-to-br from-[#CFE5FF] to-[#D9E2FC]" /><div className="flex-1"><h2 className="font-bold text-[#1B1B1B]">{item.name}</h2><p className="font-black text-[#F46200]">{formatRupiah(item.price)}</p><div className="mt-3 flex items-center gap-2"><button aria-label="Kurangi quantity" onClick={() => updateQuantity(item.id, item.quantity - 1)} className="pressable flex min-h-11 min-w-11 items-center justify-center rounded border border-[#E5E7EB]"><Minus size={14} /></button><span className="min-w-8 text-center font-bold">{item.quantity}</span><button aria-label="Tambah quantity" onClick={() => updateQuantity(item.id, item.quantity + 1)} className="pressable flex min-h-11 min-w-11 items-center justify-center rounded border border-[#E5E7EB]"><Plus size={14} /></button><button aria-label="Hapus produk" onClick={() => removeItem(item.id)} className="pressable ml-auto flex min-h-11 min-w-11 items-center justify-center rounded bg-[#E42B2B]/10 text-[#E42B2B]"><Trash2 size={16} /></button></div></div></div>)}</div>
        <aside className="market-card tdm-slide-in h-fit rounded-lg bg-white p-6"><h2 className="text-xl font-black text-[#1B1B1B]">Ringkasan</h2><div className="mt-4 grid gap-3 text-[#474747]"><p className="flex justify-between"><span>Subtotal</span><span>{formatRupiah(subtotal)}</span></p><p className="flex justify-between"><span>Estimasi ongkir</span><span>{formatRupiah(shipping)}</span></p><p className="flex justify-between border-t border-[#E5E7EB] pt-3 text-lg font-black text-[#1B1B1B]"><span>Total</span><span className="text-[#F46200]">{formatRupiah(total)}</span></p></div><Link href="/checkout" className="mt-6 block min-h-11 rounded-lg bg-[#307FE2] px-5 py-3 text-center font-bold text-white">Checkout</Link></aside>
      </div>
    </section>
  );
}
