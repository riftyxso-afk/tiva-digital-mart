import Link from "next/link";
import { ArrowRight, CheckCircle2, Gamepad2, PackageCheck, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { ProductGrid } from "@/components/products/product-grid";
import { LinkButton } from "@/components/ui/button";
import { getCategories, getProducts } from "@/lib/actions/store";

const categoryIcons = [Sparkles, Zap, Gamepad2, PackageCheck, ShieldCheck];

export default async function Home() {
  const [categories, products] = await Promise.all([getCategories(), getProducts({ limit: 10 })]);
  const benefits = ["Produk pilihan", "Cocok untuk kreator", "Harga ramah kantong", "Checkout mudah", "Bantuan via WhatsApp"];
  const faqs = [
    ["Bagaimana cara order?", "Pilih produk, masukkan ke keranjang, lalu isi form checkout."],
    ["Bagaimana cara bayar?", "Buat pesanan dulu, admin akan kirim instruksi pembayaran via WhatsApp."],
    ["Apakah produk digital dikirim otomatis?", "Untuk MVP ini produk digital dikirim manual setelah pembayaran dikonfirmasi."],
    ["Berapa lama pengiriman produk fisik?", "Estimasi 2-5 hari kerja tergantung kota dan ekspedisi."],
    ["Apakah bisa konsultasi via WhatsApp?", "Bisa. Klik tombol WhatsApp untuk tanya produk atau paket."],
  ];

  return (
    <div className="bg-[#F5F7FB]">
      <section className="section-shell grid gap-6 py-8 lg:grid-cols-[1.2fr_0.8fr] lg:py-12">
        <div className="overflow-hidden rounded-lg bg-[#307FE2] p-6 text-white shadow-[rgba(0,0,0,0.1)_0_2px_4px_0,rgba(0,0,0,0.05)_0_6px_16px_0] md:p-10">
          <span className="inline-flex rounded bg-[#F46200] px-2 py-1 text-xs font-bold">PROMO KREATOR</span>
          <h1 className="mt-4 max-w-2xl text-3xl font-black leading-tight md:text-5xl">Bikin Setup dan Konten Kamu Lebih Keren</h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-white/90">Temukan produk digital, prompt AI, template kreator, setup aesthetic, dan gaming tools pilihan dari Tiva Digital Mart.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <LinkButton href="/products" className="bg-white text-[#307FE2] hover:bg-[#EAF2FC]">Belanja Sekarang <ArrowRight className="ml-2" size={18} /></LinkButton>
            <LinkButton href="/products?category=produk-digital" className="border border-white bg-transparent text-white hover:bg-white/15">Lihat Produk Digital</LinkButton>
          </div>
        </div>
        <div className="market-card rounded-lg bg-white p-6">
          <p className="text-sm font-bold text-[#F46200]">Bundle hemat</p>
          <h2 className="mt-2 text-2xl font-black text-[#1B1B1B]">Paket Hemat Untuk Kreator dan Setup Impianmu</h2>
          <p className="mt-3 leading-7 text-[#474747]">Gabungkan prompt AI, template, lighting, dan gear setup biar konten lebih niat tanpa budget besar.</p>
          <div className="mt-5 rounded-lg bg-[#EAF2FC] p-4 text-sm font-bold text-[#215EA9]">Checkout manual, admin bantu via WhatsApp sampai beres.</div>
        </div>
      </section>

      <section id="kategori" className="section-shell py-6">
        <div className="mb-4 flex items-end justify-between"><div><p className="text-sm font-bold text-[#307FE2]">Kategori</p><h2 className="text-2xl font-black text-[#1B1B1B]">Cari berdasarkan kebutuhan</h2></div><Link href="/products" className="text-sm font-bold text-[#307FE2]">Semua produk</Link></div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {categories.map((category, index) => { const Icon = categoryIcons[index % categoryIcons.length]; return <Link key={category.id} href={`/products?category=${category.slug}`} className="market-card rounded-lg bg-white p-4 transition hover:-translate-y-0.5 hover:bg-[#EAF2FC]"><Icon className="text-[#307FE2]" /><p className="mt-3 font-bold text-[#1B1B1B]">{category.name}</p><p className="mt-1 line-clamp-2 text-xs leading-5 text-[#474747]">{category.description}</p></Link>; })}
        </div>
      </section>

      <section className="section-shell py-8">
        <div className="mb-5 flex items-end justify-between gap-4"><div><p className="text-sm font-bold text-[#307FE2]">Produk unggulan</p><h2 className="text-2xl font-black text-[#1B1B1B]">Pilihan Tiva Digital Mart</h2></div><Link href="/products" className="text-sm font-bold text-[#307FE2]">Lihat semua</Link></div>
        <ProductGrid products={products} />
      </section>

      <section className="section-shell py-8">
        <div className="grid gap-3 md:grid-cols-5">{benefits.map((benefit) => <div key={benefit} className="market-card rounded-lg bg-white p-4"><CheckCircle2 className="text-[#307FE2]" /><p className="mt-3 text-sm font-bold text-[#1B1B1B]">{benefit}</p></div>)}</div>
      </section>

      <section id="faq" className="section-shell max-w-4xl py-10">
        <h2 className="text-2xl font-black text-[#1B1B1B]">FAQ</h2>
        <div className="mt-5 grid gap-3">{faqs.map(([q, a]) => <div key={q} className="market-card rounded-lg bg-white p-5"><h3 className="font-bold text-[#1B1B1B]">{q}</h3><p className="mt-2 text-[#474747]">{a}</p></div>)}</div>
      </section>
    </div>
  );
}
