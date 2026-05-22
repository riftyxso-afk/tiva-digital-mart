import Image from "next/image";
import { notFound } from "next/navigation";
import { BadgeCheck, Truck } from "lucide-react";
import { AddToCartButton } from "@/components/products/add-to-cart-button";
import { RecommendedProducts } from "@/components/products/recommended-products";
import { formatRupiah } from "@/lib/format";
import { isValidImageUrl } from "@/lib/image";
import { getProductBySlug } from "@/lib/actions/store";

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  const imageUrl = isValidImageUrl(product.image_url) ? product.image_url : null;

  return (
    <section className="section-shell py-8">
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="market-card overflow-hidden rounded-lg bg-white p-3">
          {imageUrl ? <Image src={imageUrl} alt={product.name} width={900} height={700} unoptimized className="h-[28rem] w-full rounded object-cover" /> : <div className="flex h-[28rem] items-center justify-center rounded bg-gradient-to-br from-[#CFE5FF] to-[#D9E2FC] text-7xl font-black text-[#307FE2]/30">TDM</div>}
        </div>
        <div className="market-card rounded-lg bg-white p-6">
          <div className="flex flex-wrap gap-2 text-xs"><span className="rounded bg-[#EAF2FC] px-2 py-1 text-[#1B1B1B]">{product.categories?.name}</span>{product.badge && <span className="rounded bg-[#F46200] px-2 py-1 font-bold text-white">{product.badge}</span>}</div>
          <h1 className="mt-4 text-3xl font-black text-[#1B1B1B]">{product.name}</h1>
          <div className="mt-4 flex items-end gap-3"><p className="text-3xl font-black text-[#F46200]">{formatRupiah(product.price)}</p>{product.compare_at_price && <p className="text-base text-[#909090] line-through">{formatRupiah(product.compare_at_price)}</p>}</div>
          <p className="mt-5 leading-7 text-[#474747]">{product.description}</p>
          <div className="mt-5 grid gap-3">{product.benefits?.map((benefit) => <div key={benefit} className="flex gap-3 text-[#1B1B1B]"><BadgeCheck className="shrink-0 text-[#307FE2]" /> {benefit}</div>)}</div>
          <div className="mt-5 rounded-lg bg-[#EAF2FC] p-4 text-sm text-[#474747]"><Truck className="mb-3 text-[#307FE2]" /><p>Jenis produk: {product.product_type === "digital" ? "Digital" : "Fisik"}</p><p>Berat: {product.product_type === "physical" ? `${product.weight ?? 0} gram` : "Tanpa ongkir"}</p><p>Estimasi: {product.product_type === "digital" ? "Dikirim manual via WhatsApp" : "2-5 hari kerja"}</p></div>
          <div className="mt-6 flex flex-wrap gap-3"><AddToCartButton product={product} /><AddToCartButton product={product} buyNow /></div>
        </div>
      </div>
      <RecommendedProducts productId={product.id} categoryId={product.category_id} />
    </section>
  );
}
