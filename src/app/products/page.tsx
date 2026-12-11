import Link from "next/link";
import { ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import { ProductGrid } from "@/components/products/product-grid";
import { getCategories, getProducts } from "@/lib/store-queries";

const sortOptions = [
  { value: "terbaru", label: "Terbaru" },
  { value: "promo", label: "Promo Diskon" },
  { value: "termurah", label: "Harga Termurah" },
  { value: "termahal", label: "Harga Termahal" },
];

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const activeCategory = params.category ?? "";
  const activeQuery = params.q ?? "";
  const activeSort = params.sort ?? "terbaru";

  const [categories, products] = await Promise.all([
    getCategories(),
    getProducts({ category: activeCategory || undefined, query: activeQuery || undefined, sort: activeSort }),
  ]);

  const activeCategoryObj = categories.find((c) => c.slug === activeCategory);
  const hasFilters = Boolean(activeCategory || activeQuery || (activeSort && activeSort !== "terbaru"));

  return (
    <section className="section-shell space-y-5 py-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#64748B]">
        <Link href="/" className="hover:text-[#1B2CC1]">
          Beranda
        </Link>
        <ChevronRight size={13} />
        <span className="font-semibold text-[#1B1C1C]">
          {activeCategoryObj ? activeCategoryObj.name : "Katalog Produk"}
        </span>
      </nav>

      {/* Header & Filter Bar */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex rounded-md bg-[#EEF1FD] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#1B2CC1]">
              Katalog Marketplace
            </span>
            <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#1B1C1C]">
              {activeCategoryObj ? activeCategoryObj.name : "Semua Produk Digital & Setup"}
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              {activeCategoryObj?.description ||
                "Temukan produk digital, prompt AI, template kreator, setup aesthetic, dan gaming gear pilihan."}
            </p>
          </div>
          <p className="text-xs font-semibold text-[#64748B] tabular-nums">
            Menampilkan <span className="text-[#1B1C1C]">{products.length}</span> produk
          </p>
        </div>

        {/* Category Pills */}
        <div className="no-scrollbar mt-4 flex items-center gap-2 overflow-x-auto pb-1">
          <Link
            href={activeQuery ? `/products?q=${encodeURIComponent(activeQuery)}` : "/products"}
            className={`pressable shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              !activeCategory
                ? "border-[#1B2CC1] bg-[#1B2CC1] text-white"
                : "border-[#E5E7EB] bg-[#F8F9FC] text-[#434653] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
            }`}
          >
            Semua
          </Link>
          {categories.map((category) => {
            const isSelected = activeCategory === category.slug;
            const href = `/products?category=${encodeURIComponent(category.slug)}${
              activeQuery ? `&q=${encodeURIComponent(activeQuery)}` : ""
            }${activeSort !== "terbaru" ? `&sort=${encodeURIComponent(activeSort)}` : ""}`;
            return (
              <Link
                key={category.id}
                href={href}
                className={`pressable shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isSelected
                    ? "border-[#1B2CC1] bg-[#1B2CC1] text-white"
                    : "border-[#E5E7EB] bg-[#F8F9FC] text-[#434653] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
                }`}
              >
                {category.name}
              </Link>
            );
          })}
        </div>

        {/* Search & Sort Form */}
        <form className="mt-4 grid gap-3 border-t border-[#F1F5F9] pt-4 md:grid-cols-[1fr_210px_190px_auto]">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              name="q"
              defaultValue={activeQuery}
              placeholder="Cari nama produk..."
              className="input pl-10"
            />
          </div>

          <select name="category" defaultValue={activeCategory} className="input">
            <option value="">Semua kategori</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug}>
                {category.name}
              </option>
            ))}
          </select>

          <select name="sort" defaultValue={activeSort} className="input">
            {sortOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="pressable inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1B2CC1] px-5 text-sm font-semibold text-white hover:bg-[#16239E]"
            >
              <SlidersHorizontal size={15} />
              <span>Filter</span>
            </button>
            {hasFilters && (
              <Link
                href="/products"
                aria-label="Reset filter"
                className="pressable inline-flex h-11 items-center justify-center gap-1 rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-xs font-semibold text-[#64748B] hover:border-[#DC2626]/30 hover:text-[#DC2626]"
              >
                <X size={14} />
                <span>Reset</span>
              </Link>
            )}
          </div>
        </form>
      </div>

      <ProductGrid products={products} />
    </section>
  );
}
