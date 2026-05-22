"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, MessageCircle, Search, ShoppingCart } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { isValidImageUrl } from "@/lib/image";
import { whatsappUrl } from "@/lib/whatsapp";
import type { SiteSettings } from "@/types/store";

export function Navbar({ settings }: { settings: SiteSettings }) {
  const { count, lastAddedAt, lastAddedName } = useCart();
  const [showToast, setShowToast] = useState(false);
  const logoUrl = isValidImageUrl(settings.logoUrl) ? settings.logoUrl : null;
  const menus = [
    ["Home", "/"],
    ["Produk", "/products"],
    ["Produk Digital", "/products?category=produk-digital"],
    ["Kategori", "/#kategori"],
    ["FAQ", "/#faq"],
  ];

  useEffect(() => {
    if (!lastAddedAt) return;
    const showTimer = window.setTimeout(() => setShowToast(true), 0);
    const hideTimer = window.setTimeout(() => setShowToast(false), 1800);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [lastAddedAt]);

  return (
    <header className="sticky top-0 z-40 bg-[#307FE2] text-white shadow-[rgba(0,0,0,0.1)_0_2px_4px_0]">
      <div className="section-shell flex min-h-[60px] items-center gap-3 py-3">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-base font-black tracking-tight transition hover:scale-[1.02] sm:text-lg">{logoUrl && <Image src={logoUrl} alt={settings.brandText} width={32} height={32} unoptimized className="h-8 w-8 rounded object-cover" />}{settings.brandText}</Link>
        <form action="/products" className="hidden flex-1 items-center rounded bg-white px-3 py-2 text-[#1B1B1B] transition focus-within:scale-[1.01] md:flex">
          <Search size={16} className="mr-2 text-[#909090]" />
          <input name="q" placeholder="Cari produk digital, setup, gaming gear..." className="w-full bg-transparent text-sm outline-none placeholder:text-[#909090]" />
        </form>
        <nav className="hidden items-center gap-5 text-sm lg:flex">
          {menus.map(([label, href], index) => <Link key={href} href={href} className={`border-b-2 pb-1 transition hover:-translate-y-0.5 hover:text-white ${index === 0 ? "border-[#F46200] text-white" : "border-transparent text-white/75"}`}>{label}</Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/cart" className="pressable relative flex min-h-11 min-w-11 items-center justify-center rounded-full bg-white text-[#307FE2] shadow-[rgba(34,34,34,0.14)_0_4px_12px_0]" aria-label="Keranjang">
            <ShoppingCart size={18} />
            {count > 0 && <span key={`${count}-${lastAddedAt}`} className="tdm-pop absolute -right-1 -top-1 rounded bg-[#F46200] px-1.5 text-xs font-bold text-white">{count}</span>}
          </Link>
          <a href={whatsappUrl(undefined, settings.adminWhatsApp)} target="_blank" className="pressable hidden min-h-11 items-center rounded-lg bg-[#F46200] px-4 py-2 text-sm font-bold text-white sm:inline-flex"><MessageCircle size={16} className="mr-2" /> WhatsApp</a>
        </div>
      </div>
      <div className="section-shell pb-3 md:hidden">
        <form action="/products" className="flex items-center rounded bg-white px-3 py-2 text-[#1B1B1B]"><Search size={16} className="mr-2 text-[#909090]" /><input name="q" placeholder="Cari produk..." className="w-full bg-transparent text-sm outline-none placeholder:text-[#909090]" /></form>
      </div>
      {showToast && <div className="tdm-slide-in absolute right-4 top-full mt-2 max-w-xs rounded-lg bg-white p-3 text-sm font-bold text-[#1B1B1B] shadow-[0_12px_24px_rgba(0,0,0,0.15)]"><CheckCircle2 className="mr-2 inline text-[#307FE2]" size={18} />{lastAddedName} masuk keranjang</div>}
    </header>
  );
}
