import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, MessageSquareText, ShieldCheck, ShieldOff, Star, Store, Zap } from "lucide-react";
import { ProductDetailTabs } from "@/components/products/product-detail-tabs";
import { ProductPurchasePanel, ProductShareBar } from "@/components/products/product-purchase-panel";
import { RecommendedProducts } from "@/components/products/recommended-products";
import { getProductBySlug } from "@/lib/store-queries";
import { isValidImageUrl, resolveProductImage } from "@/lib/image";
import { getSiteSettings } from "@/lib/settings";
import { whatsappUrl } from "@/lib/whatsapp";

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getProductBySlug(slug), getSiteSettings()]);
  if (!product) notFound();

  const imageSrc = resolveProductImage(product);
  const logoSrc = isValidImageUrl(settings.logoUrl) ? settings.logoUrl : "/images/crestt-logo.png";
  const brandName = settings.brandText || "Crestt Digital";
  const waHref = whatsappUrl(`Halo admin ${brandName}, saya mau tanya produk ${product.name}.`, settings.adminWhatsApp);

  return (
    <section className="section-shell py-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
        <Link href="/" className="hover:text-[#1B2CC1]">
          Beranda
        </Link>
        <ChevronRight size={13} />
        <Link href="/products" className="hover:text-[#1B2CC1]">
          Katalog
        </Link>
        {product.categories && (
          <>
            <ChevronRight size={13} />
            <Link
              href={`/products?category=${encodeURIComponent(product.categories.slug)}`}
              className="hover:text-[#1B2CC1]"
            >
              {product.categories.name}
            </Link>
          </>
        )}
        <ChevronRight size={13} />
        <span className="font-semibold text-[#1B1C1C]">{product.name}</span>
      </nav>

      {/* Main Product Hero Card */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:p-7">
        <div className="grid gap-8 lg:grid-cols-[420px_1fr]">
          {/* Left Media Column */}
          <div>
            <div className="relative aspect-square overflow-hidden rounded-xl border border-[#EAECEF] bg-[#F8F9FC]">
              <div className="absolute left-3 top-3 z-10 flex flex-col gap-1.5">
                <span className="inline-flex w-fit items-center gap-1 rounded-md bg-[#16A34A] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                  <Zap size={12} className="fill-current" />
                  {product.product_type === "digital" ? "Digital · Dikirim Admin" : "Produk Fisik"}
                </span>
                {product.has_warranty ? (
                  <span className="inline-flex w-fit items-center gap-1 rounded-md bg-[#1B2CC1] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                    <ShieldCheck size={12} />
                    {product.warranty_text || "Bergaransi"}
                  </span>
                ) : (
                  <span className="inline-flex w-fit items-center gap-1 rounded-md bg-[#B45309] px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                    <ShieldOff size={12} />
                    Non-Garansi
                  </span>
                )}
              </div>

              <span className="absolute right-3 top-3 z-10 inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#1B2CC1] shadow-xs">
                {product.categories?.name ?? "Produk"}
              </span>

              <Image
                src={imageSrc}
                alt={product.name}
                width={800}
                height={800}
                priority
                unoptimized
                className="h-full w-full object-cover"
              />
            </div>

            <ProductShareBar productName={product.name} />
          </div>

          {/* Right Info & Purchase Column */}
          <ProductPurchasePanel product={product} adminWhatsApp={settings.adminWhatsApp} />
        </div>
      </div>

      {/* Official Store Strip Card (Exact Moonpedia frame_15/16 strip) */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-[#D2DBFA] bg-[#1B2CC1] shadow-xs">
            <Image
              src={logoSrc}
              alt={brandName}
              width={48}
              height={48}
              unoptimized
              className="h-full w-full scale-110 rounded-full object-cover"
            />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-extrabold text-[#1B1C1C]">{brandName}</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#15803D]">
                <ShieldCheck size={11} />
                Official Store
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#64748B]">Aktif setiap hari · Respon cepat via WhatsApp · Indonesia</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs">
          <div>
            <p className="text-[#94A3B8]">Rating Toko</p>
            <p className="mt-0.5 flex items-center gap-1 font-bold text-[#1B1C1C]">
              <Star size={12} className="fill-[#F59E0B] text-[#F59E0B]" />
              5.0
            </p>
          </div>
          <div>
            <p className="text-[#94A3B8]">Tipe Pengiriman</p>
            <p className="mt-0.5 font-bold text-[#16A34A]">
              {product.product_type === "digital" ? "Redeem Token" : "Ekspedisi"}
            </p>
          </div>
          <div>
            <p className="text-[#94A3B8]">Status Toko</p>
            <p className="mt-0.5 font-bold text-[#1B1C1C]">Merchant Aktif</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="pressable inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-bold text-[#1B1C1C] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
          >
            <MessageSquareText size={14} />
            <span>Chat Penjual</span>
          </a>
          <Link
            href="/products"
            className="pressable inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#1B2CC1] px-4 text-xs font-bold text-white hover:bg-[#16239E]"
          >
            <Store size={14} />
            <span>Kunjungi Katalog</span>
          </Link>
        </div>
      </div>

      {/* Tabs Card */}
      <ProductDetailTabs product={product} />

      {/* Related Products */}
      <RecommendedProducts
        productId={product.id}
        categoryId={product.category_id}
        title={product.categories?.name ? `Produk Serupa di Kategori ${product.categories.name}` : "Produk Serupa Pilihan"}
        subtitle="Pilihan produk digital & setup terlaris dengan garansi resmi"
      />
    </section>
  );
}
