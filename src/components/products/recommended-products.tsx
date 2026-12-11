import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ProductGrid } from "@/components/products/product-grid";
import { getRecommendedProducts } from "@/lib/recommendations";

export async function RecommendedProducts({
  productId,
  categoryId,
  title = "Produk Serupa Pilihan",
  subtitle = "Pilihan produk digital & setup terlaris dengan garansi aman",
}: {
  productId?: string;
  categoryId?: string | null;
  title?: string;
  subtitle?: string;
}) {
  const products = await getRecommendedProducts({ productId, categoryId, limit: 5 });
  if (!products.length) return null;

  return (
    <section className="mt-10">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-[18px] font-bold tracking-tight text-[#1B1C1C]">{title}</h2>
          <p className="mt-0.5 text-xs text-[#64748B]">{subtitle}</p>
        </div>
        <Link
          href="/products"
          className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1B2CC1] hover:text-[#16239E] sm:text-sm"
        >
          <span>Lihat Semua</span>
          <ChevronRight size={15} />
        </Link>
      </div>
      <ProductGrid products={products} columns={5} />
    </section>
  );
}
