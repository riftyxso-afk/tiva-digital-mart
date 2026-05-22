import { ProductGrid } from "@/components/products/product-grid";
import { getCategories, getProducts } from "@/lib/actions/store";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const [categories, products] = await Promise.all([
    getCategories(),
    getProducts({ category: params.category, query: params.q, sort: params.sort }),
  ]);

  return (
    <section className="section-shell py-8">
      <div className="mb-5 rounded-lg bg-white p-5 shadow-[rgba(0,0,0,0.1)_0_2px_4px_0,rgba(0,0,0,0.05)_0_6px_16px_0]">
        <p className="text-sm font-bold text-[#307FE2]">Katalog produk</p>
        <h1 className="text-3xl font-black text-[#1B1B1B]">Produk Tiva Digital Mart</h1>
        <p className="mt-2 text-[#474747]">Cari produk digital, setup aesthetic, gaming gear, dan creator tools.</p>
      </div>
      <form className="market-card mb-6 grid gap-3 rounded-lg bg-white p-4 md:grid-cols-[1fr_220px_180px_auto]">
        <label className="grid gap-1 text-xs text-[#474747]">Search<input name="q" defaultValue={params.q} placeholder="Cari produk..." className="input" /></label>
        <label className="grid gap-1 text-xs text-[#474747]">Kategori<select name="category" defaultValue={params.category ?? ""} className="input"><option value="">Semua kategori</option>{categories.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}</select></label>
        <label className="grid gap-1 text-xs text-[#474747]">Sort<select name="sort" defaultValue={params.sort ?? "terbaru"} className="input"><option value="terbaru">Terbaru</option><option value="termurah">Termurah</option><option value="termahal">Termahal</option><option value="promo">Promo</option></select></label>
        <button className="min-h-11 self-end rounded-lg bg-[#307FE2] px-5 py-2 font-bold text-white hover:bg-[#2C77D2]">Terapkan</button>
      </form>
      <ProductGrid products={products} />
    </section>
  );
}
