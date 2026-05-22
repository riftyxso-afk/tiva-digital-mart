import { ProductCard } from "@/components/products/product-card";
import type { Product } from "@/types/store";

export function ProductGrid({ products }: { products: Product[] }) {
  if (!products.length) return <div className="market-card tdm-fade-up rounded-lg p-10 text-center text-[#474747]">Produk belum tersedia.</div>;
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">{products.map((product, index) => <div key={product.id} className="tdm-fade-up" style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}><ProductCard product={product} /></div>)}</div>;
}
