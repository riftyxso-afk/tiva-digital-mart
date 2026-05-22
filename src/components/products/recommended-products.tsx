import { ProductGrid } from "@/components/products/product-grid";
import { getRecommendedProducts } from "@/lib/recommendations";

export async function RecommendedProducts({ productId, categoryId, title = "Rekomendasi AI Tiva" }: { productId?: string; categoryId?: string | null; title?: string }) {
  const products = await getRecommendedProducts({ productId, categoryId, limit: 4 });
  if (!products.length) return null;
  return <section className="mt-10"><h2 className="mb-5 text-2xl font-black text-[#1B1B1B]">{title}</h2><ProductGrid products={products} /></section>;
}
