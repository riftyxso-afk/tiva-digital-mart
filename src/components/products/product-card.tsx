import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { isValidImageUrl } from "@/lib/image";
import type { Product } from "@/types/store";
import { AddToCartButton } from "./add-to-cart-button";

export function ProductCard({ product }: { product: Product }) {
  const discount = product.compare_at_price ? Math.max(1, Math.round((1 - product.price / product.compare_at_price) * 100)) : null;
  const imageUrl = isValidImageUrl(product.image_url) ? product.image_url : null;

  return (
    <div className="market-card group overflow-hidden rounded-lg bg-white text-[#1B1B1B] transition hover:-translate-y-0.5">
      <Link href={`/products/${product.slug}`} className="relative block overflow-hidden bg-[#EAF2FC]">
        {discount && <span className="absolute left-2 top-2 z-10 rounded bg-[#E42B2B] px-2 py-1 text-xs font-bold text-white">-{discount}%</span>}
        {imageUrl ? <Image src={imageUrl} alt={product.name} width={600} height={450} unoptimized className="h-40 w-full object-cover transition group-hover:scale-105 sm:h-52" /> : <div className="flex h-40 items-center justify-center bg-gradient-to-br from-[#CFE5FF] to-[#D9E2FC] text-4xl font-black text-[#307FE2]/30 sm:h-52">TDM</div>}
      </Link>
      <div className="p-3">
        <div className="mb-2 flex items-center justify-between gap-2 text-xs">
          <span className="rounded bg-[#EAF2FC] px-2 py-1 text-[#1B1B1B]">{product.categories?.name ?? "Produk"}</span>
          {product.badge && <span className="rounded bg-[#F46200] px-2 py-1 font-bold text-white">{product.badge}</span>}
        </div>
        <Link href={`/products/${product.slug}`} className="line-clamp-2 min-h-10 text-sm font-bold leading-5 text-[#1B1B1B] hover:text-[#307FE2]">{product.name}</Link>
        <div className="mt-2 flex items-center gap-1 text-[#F46200]"><Star size={14} fill="currentColor" /> <span className="text-xs text-[#474747]">4.9 Terjual 100+</span></div>
        <div className="mt-2">
          <p className="text-base font-black text-[#F46200]">{formatRupiah(product.price)}</p>
          {product.compare_at_price && <p className="text-xs text-[#909090] line-through">{formatRupiah(product.compare_at_price)}</p>}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Link href={`/products/${product.slug}`} className="flex min-h-11 items-center justify-center rounded border border-[#E5E7EB] px-3 py-2 text-center text-xs font-bold text-[#307FE2] hover:bg-[#EAF2FC]">Detail</Link>
          <AddToCartButton product={product} />
        </div>
      </div>
    </div>
  );
}
