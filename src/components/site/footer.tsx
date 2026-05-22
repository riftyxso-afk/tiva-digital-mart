import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-12 border-t border-[#E5E7EB] bg-white text-[#474747]">
      <div className="section-shell grid gap-8 py-10 md:grid-cols-3">
        <div>
          <h3 className="text-xl font-black text-[#1B1B1B]">Tiva Digital Mart</h3>
          <p className="mt-3 text-sm leading-6">Marketplace produk digital, prompt AI, template konten, setup aesthetic, gaming gear, dan creator tools.</p>
        </div>
        <div className="grid gap-2 text-sm">
          <Link href="/products" className="hover:text-[#307FE2]">Produk</Link>
          <Link href="/products?category=produk-digital" className="hover:text-[#307FE2]">Produk Digital</Link>
          <Link href="/#faq" className="hover:text-[#307FE2]">FAQ</Link>
          <Link href="/redeem" className="hover:text-[#307FE2]">Redeem Produk</Link>
          <Link href="/admin/login" className="hover:text-[#307FE2]">Admin</Link>
        </div>
        <div className="text-sm">
          <p className="font-bold text-[#1B1B1B]">WhatsApp: +6285155031983</p>
          <p className="mt-2">Instagram / TikTok / YouTube: segera hadir</p>
        </div>
      </div>
    </footer>
  );
}
