import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { ProductCard } from "@/components/products/product-card";
import type { Product } from "@/types/store";

export function ProductGrid({ products, columns = 6 }: { products: Product[]; columns?: 5 | 6 }) {
  if (!products.length) {
    return (
      <div className="tdm-fade-up flex flex-col items-center justify-center rounded-2xl border border-[#E5E7EB] bg-white px-6 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF1FD] text-[#1B2CC1]">
          <PackageSearch size={22} />
        </div>
        <p className="mt-3 text-base font-bold text-[#1B1C1C]">Produk belum ditemukan</p>
        <p className="mt-1 max-w-sm text-sm text-[#64748B]">
          Coba kata kunci lain atau lihat seluruh katalog produk digital dan setup kami.
        </p>
        <Link
          href="/products"
          className="pressable mt-5 inline-flex h-10 items-center rounded-xl bg-[#1B2CC1] px-4 text-sm font-semibold text-white hover:bg-[#16239E]"
        >
          Lihat Semua Produk
        </Link>
      </div>
    );
  }

  const gridClass =
    columns === 5
      ? "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
      : "grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6";

  return (
    <div className={gridClass}>
      {products.map((product, index) => (
        <div
          key={product.id}
          className="tdm-fade-up"
          style={{ animationDelay: `${Math.min(index, 7) * 35}ms` }}
        >
          <ProductCard product={product} />
        </div>
      ))}
    </div>
  );
}
