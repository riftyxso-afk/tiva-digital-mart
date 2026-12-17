import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, ShieldOff, Star, Store, Zap } from "lucide-react";
import { resolveProductImage } from "@/lib/image";
import { formatRupiah } from "@/lib/format";
import type { Product } from "@/types/store";
import { AddToCartButton } from "./add-to-cart-button";

export function ProductCard({ product }: { product: Product }) {
  const hasDiscount = Boolean(product.compare_at_price && product.compare_at_price > product.price);
  const discount = hasDiscount
    ? Math.max(1, Math.round((1 - product.price / (product.compare_at_price as number)) * 100))
    : null;
  const imageSrc = resolveProductImage(product);
  const isFeatured = Boolean(
    product.badge && ["best seller", "terlaris", "creator pick"].includes(product.badge.toLowerCase()),
  );

  return (
    <article className="mp-card-hover group flex h-full flex-col overflow-hidden rounded-xl border border-[#EAECEF] bg-white">
      <Link
        href={`/products/${product.slug}`}
        className="relative block aspect-square w-full overflow-hidden bg-[#F4F6FA]"
      >
        {discount ? (
          <span className="absolute left-2 top-2 z-10 rounded-md bg-[#DC2626] px-2 py-0.5 text-[11px] font-bold text-white shadow-xs tabular-nums">
            -{discount}%
          </span>
        ) : product.badge ? (
          <span className="absolute left-2 top-2 z-10 rounded-md border border-[#E5E7EB]/80 bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#1B1C1C] shadow-xs">
            {product.badge}
          </span>
        ) : null}

        {discount && product.badge && (
          <span className="absolute right-2 top-2 z-10 rounded-md border border-[#E5E7EB]/80 bg-white/95 px-1.5 py-0.5 text-[10px] font-semibold text-[#434653] shadow-xs">
            {product.badge}
          </span>
        )}

        <Image
          src={imageSrc}
          alt={product.name}
          width={480}
          height={480}
          unoptimized
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
        />

        <span className="absolute bottom-2 right-2 z-10 inline-flex items-center gap-1 rounded-md bg-[#181C24]/90 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
          <Zap size={10} className="fill-current" />
          {product.product_type === "digital" ? "Digital" : "Fisik"}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-3">
        <Link
          href={`/products/${product.slug}`}
          className="line-clamp-2 min-h-[36px] text-[13px] font-semibold leading-[1.38] text-[#1B1C1C] transition-colors group-hover:text-[#1B2CC1]"
        >
          {product.name}
        </Link>

        <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
          <p className="text-[15px] font-extrabold text-[#1B2CC1] tabular-nums">{formatRupiah(product.price)}</p>
          {hasDiscount && (
            <p className="text-[11px] text-[#94A3B8] line-through tabular-nums">
              {formatRupiah(product.compare_at_price as number)}
            </p>
          )}
        </div>

        {product.has_warranty ? (
          <div className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-[#16A34A]">
            <ShieldCheck size={12} className="shrink-0" />
            <span className="truncate">{product.warranty_text || "Bergaransi"}</span>
          </div>
        ) : (
          <div className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-[#B45309]">
            <ShieldOff size={12} className="shrink-0" />
            <span className="truncate">Non-Garansi</span>
          </div>
        )}

        <div className="mt-1 flex items-center gap-1 text-[11px] text-[#64748B]">
          <Store size={11} className="shrink-0 text-[#94A3B8]" />
          <span className="truncate">{product.categories?.name ?? "Crestt Official"}</span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2.5 mt-2.5">
          {isFeatured ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#434653] tabular-nums">
              <Star size={12} className="fill-[#F59E0B] text-[#F59E0B]" />
              5.0
            </span>
          ) : (
            <span className="rounded bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-semibold text-[#15803D]">
              Baru
            </span>
          )}

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-[#64748B] tabular-nums">
              {product.stock > 50 ? "Ready" : `Stok ${product.stock}`}
            </span>
            <AddToCartButton product={product} variant="icon" />
          </div>
        </div>
      </div>
    </article>
  );
}
