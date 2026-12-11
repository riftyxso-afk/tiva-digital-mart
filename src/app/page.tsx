import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  ChevronDown,
  MessageCircle,
  Percent,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
} from "lucide-react";
import { CategoryStrip } from "@/components/home/category-strip";
import { ProductGrid } from "@/components/products/product-grid";
import { getCategories, getProducts } from "@/lib/store-queries";
import { getSiteSettings } from "@/lib/settings";
import { whatsappUrl } from "@/lib/whatsapp";

const featuredHighlights = [
  { label: "AI Prompt", dot: "bg-[#1B2CC1]" },
  { label: "Canva Pro", dot: "bg-[#7C3AED]" },
  { label: "RGB Setup", dot: "bg-[#0EA5E9]" },
  { label: "Gaming Gear", dot: "bg-[#16A34A]" },
  { label: "Creator Kit", dot: "bg-[#EA580C]" },
];

const faqs = [
  [
    "Bagaimana cara melakukan pemesanan?",
    "Pilih produk yang kamu inginkan, klik Tambah Keranjang atau Beli Sekarang, lalu lengkapi formulir checkout.",
  ],
  [
    "Metode pembayaran apa saja yang didukung?",
    "Kami mendukung QRIS, Transfer Bank (BCA, Mandiri, SeaBank), serta E-Wallet (GoPay, OVO, DANA, ShopeePay).",
  ],
  [
    "Bagaimana cara klaim produk digital?",
    "Setelah pembayaran diverifikasi admin, kamu akan menerima kode Redeem Token di halaman Status Pesanan dan WhatsApp untuk langsung membuka file di menu Redeem.",
  ],
  [
    "Berapa lama estimasi pengiriman produk fisik?",
    "Estimasi pengiriman produk fisik adalah 2–5 hari kerja tergantung kota tujuan dan layanan ekspedisi pilihanmu.",
  ],
  [
    "Apakah tersedia promo diskon?",
    "Tersedia! Gunakan kode promo SHARECRESTT50 saat checkout dengan melampirkan bukti share untuk menikmati potongan harga spesial.",
  ],
];

export default async function Home() {
  const [settings, categories, allProducts] = await Promise.all([
    getSiteSettings(),
    getCategories(),
    getProducts({ limit: 18 }),
  ]);

  const brandName = settings.brandText || "Crestt Digital";
  const brandFirst = brandName.trim().split(/\s+/)[0] || "Crestt";
  const waLink = whatsappUrl(undefined, settings.adminWhatsApp);

  const recommendedProducts = allProducts.slice(0, 12);
  const promoProducts = allProducts
    .filter((product) => product.compare_at_price && product.compare_at_price > product.price)
    .slice(0, 6);
  const newestProducts = allProducts.slice(0, 6);

  const channels = [
    {
      tag: "SALURAN RESMI",
      tagStyle: "bg-[#ECFDF5] text-[#15803D]",
      iconBg: "bg-[#ECFDF5] text-[#16A34A]",
      title: "Join Saluran WhatsApp",
      desc: "Update promo & info restock resmi",
      href: waLink,
      external: true,
      icon: "wa" as const,
    },
    {
      tag: "KONSULTASI CEPAT",
      tagStyle: "bg-[#ECFDF5] text-[#15803D]",
      iconBg: "bg-[#ECFDF5] text-[#16A34A]",
      title: "Chat Admin WhatsApp",
      desc: "Tanya stok, rekomendasi & bantuan order",
      href: waLink,
      external: true,
      icon: "wa" as const,
    },
    {
      tag: "REDEEM INSTAN",
      tagStyle: "bg-[#EEF1FD] text-[#1B2CC1]",
      iconBg: "bg-[#EEF1FD] text-[#1B2CC1]",
      title: "Redeem Produk Digital",
      desc: "Klaim token digital 1x klik praktis",
      href: "/redeem",
      external: false,
      icon: "ticket" as const,
    },
    {
      tag: "PROMO SPESIAL",
      tagStyle: "bg-[#EEF1FD] text-[#1B2CC1]",
      iconBg: "bg-[#EEF1FD] text-[#1B2CC1]",
      title: "Diskon Share 50%",
      desc: "Pakai kode SHARECRESTT50 saat checkout",
      href: "/products?sort=promo",
      external: false,
      icon: "promo" as const,
    },
  ];

  return (
    <div className="section-shell space-y-6 py-5 sm:py-6">
      {/* Hero Bento Grid (Exact Moonpedia Layout) */}
      <section className="grid gap-4 lg:grid-cols-[1.85fr_1fr]">
        {/* Main Hero Banner */}
        <div className="relative flex min-h-[250px] items-center justify-center overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:min-h-[296px]">
          <Image
            src="/images/hero-main-banner.jpg?v=2"
            alt={`${brandName} Banner`}
            fill
            priority
            unoptimized
            className="object-cover object-center"
          />

          <div className="relative z-10 mx-3 max-w-[330px] rounded-2xl bg-white/95 px-4 py-4 text-center backdrop-blur-[2px] sm:mx-auto sm:max-w-[390px] sm:bg-white/90 sm:px-5 sm:py-5 lg:max-w-[350px] lg:bg-transparent lg:px-2 lg:backdrop-blur-none xl:max-w-[420px]">
            <div
              aria-hidden="true"
              className="mx-auto mb-2.5 h-5 w-8 overflow-hidden rounded-[3px] border border-black/10 shadow-xs"
            >
              <div className="h-1/2 w-full bg-[#DC2626]" />
              <div className="h-1/2 w-full bg-white" />
            </div>

            <h1 className="text-xl font-extrabold leading-tight tracking-tight text-[#1B2CC1] sm:text-2xl lg:text-[22px] xl:text-[26px]">
              {brandName} Pilihan Indonesia
            </h1>
            <p className="mx-auto mt-1.5 max-w-[340px] text-xs font-semibold leading-relaxed text-[#1B1C1C] xl:max-w-[390px] xl:text-[13px]">
              Tempat Belanja Produk Digital &amp; Setup Kreator No. 1 di Indonesia
            </p>

            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5">
              {featuredHighlights.map((item) => (
                <Link
                  key={item.label}
                  href="/products"
                  className="pressable inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1B1C1C] shadow-[0_2px_6px_rgba(15,23,42,0.05)] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
                >
                  <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                  {item.label}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Right Stacked Promo Banners */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <Link
            href="/products?category=produk-digital"
            className="pressable group relative flex min-h-[140px] items-center justify-center overflow-hidden rounded-2xl bg-[#1B2CC1] p-5 text-center text-white shadow-[0_4px_16px_rgba(27,44,193,0.18)]"
          >
            <Image
              src="/images/hero-side-trust.jpg"
              alt="Produk Digital Terpercaya"
              fill
              unoptimized
              className="object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div className="relative z-10 max-w-[235px]">
              <p className="text-[13px] font-bold leading-snug text-white drop-shadow-xs sm:text-[14px]">
                Produk Digital Berkualitas &amp; Terpercaya ada di{" "}
                <span className="mt-1 inline-block rounded-full bg-white px-2.5 py-0.5 text-xs font-extrabold text-[#1B2CC1]">
                  {brandFirst}
                </span>
              </p>
            </div>
          </Link>

          <Link
            href="/products"
            className="pressable group relative flex min-h-[140px] items-center overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
          >
            <Image
              src="/images/hero-side-promo.jpg"
              alt="Upgrade Setup dan Kontenmu"
              fill
              unoptimized
              className="object-cover object-right transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div className="relative z-10 max-w-[185px] rounded-xl bg-white/85 pr-2 backdrop-blur-[1px] sm:max-w-[52%] sm:bg-transparent sm:backdrop-blur-none">
              <p className="text-[15px] font-extrabold leading-snug tracking-tight text-[#1B1C1C]">
                Setupmu, Kontenmu.
                <br />
                Mulai Belanja di <span className="text-[#1B2CC1]">{brandFirst}</span>
              </p>
              <p className="mt-1 text-[11px] leading-4 text-[#64748B]">
                Prompt AI, template &amp; gear setup hemat hingga 50%.
              </p>
              <span className="mt-2.5 inline-flex items-center rounded-lg bg-[#1B2CC1] px-3 py-1.5 text-[11px] font-bold text-white transition-colors group-hover:bg-[#16239E]">
                Lihat Katalog
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Official Community & Channel Strip */}
      <section
        id="komunitas"
        className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF1FD] text-[#1B2CC1]">
              <Users size={18} />
            </div>
            <div>
              <h2 className="text-[15px] font-bold tracking-tight text-[#1B1C1C] sm:text-[16px]">
                Gabung Komunitas Resmi {brandName}
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Lebih dekat dengan kami! Dapatkan info promo terbaru, update produk digital, dan bantuan langsung.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-3 py-1 text-[11px] font-semibold text-[#15803D]">
            <ShieldCheck size={13} />
            Kanal Resmi Terverifikasi
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {channels.map((ch) => {
            const inner = (
              <>
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ch.iconBg}`}>
                  {ch.icon === "wa" ? (
                    <MessageCircle size={18} />
                  ) : ch.icon === "ticket" ? (
                    <Ticket size={18} />
                  ) : (
                    <Percent size={18} />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <span className={`inline-block rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wide ${ch.tagStyle}`}>
                    {ch.tag}
                  </span>
                  <p className="mt-1 truncate text-[13px] font-bold text-[#1B1C1C] group-hover:text-[#1B2CC1]">
                    {ch.title}
                  </p>
                  <p className="truncate text-[11px] text-[#64748B]">{ch.desc}</p>
                </div>
                <ArrowUpRight
                  size={15}
                  className="shrink-0 text-[#94A3B8] transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#1B2CC1]"
                />
              </>
            );

            return ch.external ? (
              <a
                key={ch.title}
                href={ch.href}
                target="_blank"
                rel="noreferrer"
                className="pressable group flex items-center gap-3 rounded-xl border border-[#EAECEF] bg-white p-3.5 transition-colors hover:border-[#1B2CC1]/30 hover:bg-[#FAFBFD]"
              >
                {inner}
              </a>
            ) : (
              <Link
                key={ch.title}
                href={ch.href}
                className="pressable group flex items-center gap-3 rounded-xl border border-[#EAECEF] bg-white p-3.5 transition-colors hover:border-[#1B2CC1]/30 hover:bg-[#FAFBFD]"
              >
                {inner}
              </Link>
            );
          })}
        </div>
      </section>

      {/* Kategori Produk Digital Rail */}
      <CategoryStrip categories={categories} />

      {/* Rekomendasi Untuk Kamu */}
      <section className="pt-2">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-[18px] font-bold tracking-tight text-[#1B1C1C] sm:text-[19px]">
              Rekomendasi Untuk Kamu
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Dipilih khusus berdasarkan minat dan aktivitas belanja produk digital &amp; setup
            </p>
          </div>
          <Link href="/products" className="shrink-0 text-xs font-bold text-[#1B2CC1] hover:text-[#16239E] sm:text-sm">
            Lihat Semua
          </Link>
        </div>
        <ProductGrid products={recommendedProducts} />
      </section>

      {/* Flash & Promo Diskon */}
      {promoProducts.length > 0 && (
        <section className="pt-2">
          <div className="mb-4 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-[18px] font-bold tracking-tight text-[#1B1C1C] sm:text-[19px]">
                Flash &amp; Promo Diskon
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Hemat lebih banyak dengan potongan harga spesial pilihan kami
              </p>
            </div>
            <Link
              href="/products?sort=promo"
              className="shrink-0 text-xs font-bold text-[#1B2CC1] hover:text-[#16239E] sm:text-sm"
            >
              Lihat Semua
            </Link>
          </div>
          <ProductGrid products={promoProducts} />
        </section>
      )}

      {/* Produk Terbaru */}
      <section className="pt-2">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-[18px] font-bold tracking-tight text-[#1B1C1C] sm:text-[19px]">
              Produk Terbaru
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Koleksi produk digital, prompt AI, dan perlengkapan setup yang baru saja dirilis
            </p>
          </div>
          <Link
            href="/products?sort=terbaru"
            className="shrink-0 text-xs font-bold text-[#1B2CC1] hover:text-[#16239E] sm:text-sm"
          >
            Lihat Semua
          </Link>
        </div>
        <ProductGrid products={newestProducts} />
      </section>

      {/* FAQ Section */}
      <section id="faq" className="pt-2">
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6">
          <div className="mb-5 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF1FD] text-[#1B2CC1]">
              <Sparkles size={16} />
            </div>
            <div>
              <h2 className="text-[17px] font-bold tracking-tight text-[#1B1C1C]">Pertanyaan Umum</h2>
              <p className="text-xs text-[#64748B]">Informasi cepat seputar pemesanan, pembayaran, dan redeem token</p>
            </div>
          </div>

          <div className="divide-y divide-[#F1F5F9]">
            {faqs.map(([question, answer]) => (
              <details key={question} className="group py-3.5 first:pt-0 last:pb-0">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-[#1B1C1C] transition-colors hover:text-[#1B2CC1]">
                  <span>{question}</span>
                  <ChevronDown
                    size={16}
                    className="shrink-0 text-[#94A3B8] transition-transform duration-200 group-open:rotate-180 group-open:text-[#1B2CC1]"
                  />
                </summary>
                <p className="mt-2.5 pr-6 text-[13px] leading-6 text-[#64748B]">{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
