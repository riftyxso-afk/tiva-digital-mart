"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { AlertCircle, Boxes, Check, FolderPlus, KeyRound, Plus, Search, Trash2, X } from "lucide-react";
import { ProductImageUploader } from "@/components/admin/product-image-uploader";
import { ProductInventoryModal } from "@/components/admin/product-inventory-modal";
import { ProductWarrantyField } from "@/components/admin/product-warranty-field";
import {
  deleteCategoryAction,
  deleteProductAction,
  toggleProductAction,
  upsertCategoryAction,
  upsertProductAction,
} from "@/lib/actions/admin";
import { resolveProductImage } from "@/lib/image";
import { formatRupiah } from "@/lib/format";
import type { Category, Product } from "@/types/store";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function productToForm(p?: Product | null, defaultCategoryId = "") {
  return {
    id: p?.id ?? "",
    name: p?.name ?? "",
    slug: p?.slug ?? "",
    category_id: p?.category_id ?? defaultCategoryId,
    product_type: (p?.product_type ?? "digital") as "digital" | "physical",
    price: String(p?.price ?? ""),
    compare_at_price: p?.compare_at_price != null ? String(p.compare_at_price) : "",
    cost_price: p?.cost_price != null ? String(p.cost_price) : "",
    stock: String(p?.stock ?? 99),
    weight: p?.weight != null ? String(p.weight) : "",
    image_url: p?.image_url ?? "",
    badge: p?.badge ?? "",
    digital_file_link: p?.digital_file_link ?? "",
    digital_delivery_note: p?.digital_delivery_note ?? "",
    has_warranty: p?.has_warranty ?? false,
    warranty_text: p?.warranty_text ?? "",
    description: p?.description ?? "",
    benefits: p?.benefits?.join("\n") ?? "",
    is_active: p?.is_active ?? true,
  };
}

export function ProductsWorkspace({
  initialProducts,
  initialCategories,
}: {
  initialProducts: Product[];
  initialCategories: Category[];
}) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(initialProducts[0]?.id ?? null);
  const [form, setForm] = useState(() => productToForm(initialProducts[0], initialCategories[0]?.id ?? ""));
  const [showCatModal, setShowCatModal] = useState(false);
  const [inventoryProduct, setInventoryProduct] = useState<Product | null>(null);
  const [catName, setCatName] = useState("");
  const [catSlug, setCatSlug] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [uploadResetKey, setUploadResetKey] = useState(0);
  const [isPending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== "all" && p.category_id !== categoryFilter) return false;
      if (typeFilter !== "all" && p.product_type !== typeFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.slug.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, categoryFilter, typeFilter, search]);

  function notify(msg: string, type: "success" | "error" = "success") {
    setToast({ message: msg, type });
    window.setTimeout(() => setToast(null), 3500);
  }

  function selectProduct(p: Product) {
    setSelectedId(p.id);
    setForm(productToForm(p, categories[0]?.id ?? ""));
    setUploadResetKey((k) => k + 1);
  }

  function startNewProduct() {
    setSelectedId(null);
    setForm(productToForm(null, categories[0]?.id ?? ""));
    setUploadResetKey((k) => k + 1);
  }

  function handleSaveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const fd = new FormData(formElement);
    if (!fd.get("slug")) fd.set("slug", slugify(form.name));
    fd.set("inline", "1");

    startTransition(async () => {
      const result = await upsertProductAction(fd);
      if (!result || !result.ok) {
        notify((result && "error" in result && result.error) || "Gagal menyimpan produk.", "error");
        return;
      }

      const saved = result.product;
      setProducts((prev) =>
        form.id ? prev.map((p) => (p.id === form.id ? saved : p)) : [saved, ...prev],
      );
      setSelectedId(saved.id);
      setForm(productToForm(saved, categories[0]?.id ?? ""));
      setUploadResetKey((k) => k + 1);
      notify(form.id ? "Perubahan produk disimpan ke database." : "Produk baru diterbitkan ke database.");
    });
  }

  function handleDeleteProduct() {
    if (!form.id) return;
    const idToDelete = form.id;
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("id", idToDelete);
        await deleteProductAction(fd);
        const next = products.filter((p) => p.id !== idToDelete);
        setProducts(next);
        if (next[0]) selectProduct(next[0]);
        else startNewProduct();
        notify("Produk berhasil dihapus.");
      } catch (error) {
        notify(error instanceof Error ? error.message : "Gagal menghapus produk.", "error");
      }
    });
  }

  function handleToggleActive(p: Product) {
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("id", p.id);
        fd.set("is_active", String(p.is_active));
        await toggleProductAction(fd);
        setProducts((prev) => prev.map((item) => (item.id === p.id ? { ...item, is_active: !item.is_active } : item)));
        if (form.id === p.id) setForm((f) => ({ ...f, is_active: !f.is_active }));
      } catch (error) {
        notify(error instanceof Error ? error.message : "Gagal memperbarui status produk.", "error");
      }
    });
  }

  function handleAddCategory(event: React.FormEvent) {
    event.preventDefault();
    if (!catName.trim()) return;
    const slug = (catSlug || slugify(catName)).trim();
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("inline", "1");
        fd.set("name", catName.trim());
        fd.set("slug", slug);
        fd.set("description", catDesc.trim());
        const result = await upsertCategoryAction(fd);
        if (result && result.ok) {
          setCategories((prev) => [...prev, result.category]);
          if (!form.category_id) {
            setForm((f) => ({ ...f, category_id: result.category.id }));
          }
          setCatName("");
          setCatSlug("");
          setCatDesc("");
          notify(`Kategori "${result.category.name}" ditambahkan ke database.`);
        }
      } catch (error) {
        notify(error instanceof Error ? error.message : "Gagal menambah kategori.", "error");
      }
    });
  }

  function handleDeleteCategory(id: string) {
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("id", id);
        await deleteCategoryAction(fd);
        setCategories((prev) => prev.filter((c) => c.id !== id));
        notify("Kategori dihapus.");
      } catch (error) {
        notify(error instanceof Error ? error.message : "Gagal menghapus kategori.", "error");
      }
    });
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-[28px]">
            Produk &amp; Kategori
          </h1>
          <p className="mt-1 text-sm text-[#71717A]">
            Tambah, edit, upload foto produk, atur harga modal &amp; margin, serta kelola stok akun / file .txt secara langsung.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/supplier"
            className="pressable inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D2DBFA] bg-[#EEF1FD] px-4 text-xs font-bold text-[#1B2CC1] hover:bg-[#D2DBFA]"
          >
            <Boxes size={14} />
            <span>Ambil dari Supplier</span>
          </Link>
          <button
            type="button"
            onClick={() => setShowCatModal(true)}
            className="pressable inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E8EBF1] bg-white px-4 text-xs font-bold text-[#18181B] shadow-xs hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
          >
            <FolderPlus size={14} />
            <span>Kelola Kategori</span>
          </button>
          <button
            type="button"
            onClick={startNewProduct}
            className="pressable inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1B2CC1] px-5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(27,44,193,0.24)] hover:bg-[#142094]"
          >
            <Plus size={14} />
            <span>Tambah Produk</span>
          </button>
        </div>
      </div>

      {toast && (
        <div
          className={`tdm-slide-in flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-bold ${
            toast.type === "error"
              ? "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
              : "border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]"
          }`}
        >
          {toast.type === "error" ? <AlertCircle size={15} /> : <Check size={15} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter("all")}
          className={`pressable rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
            categoryFilter === "all"
              ? "bg-[#18181B] text-white"
              : "border border-[#E8EBF1] bg-white text-[#3F3F46] hover:border-[#1B2CC1]/40"
          }`}
        >
          Semua Produk ({products.length})
        </button>
        {categories.map((cat) => {
          const count = products.filter((p) => p.category_id === cat.id).length;
          const active = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`pressable rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                active
                  ? "bg-[#1B2CC1] text-white"
                  : "border border-[#E8EBF1] bg-white text-[#3F3F46] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
              }`}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-4 xl:grid-cols-[1fr_460px]">
        {/* Left: Product Inventory Table */}
        <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1">
              <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A1A1AA]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama produk atau slug..."
                className="h-10 w-full rounded-full border border-[#E8EBF1] bg-[#F7F8FB] pl-10 pr-4 text-xs outline-none focus:border-[#1B2CC1] focus:bg-white"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              aria-label="Filter tipe produk"
              className="h-10 rounded-full border border-[#E8EBF1] bg-white px-4 text-xs font-semibold text-[#18181B] outline-none focus:border-[#1B2CC1]"
            >
              <option value="all">Semua Tipe</option>
              <option value="digital">Digital</option>
              <option value="physical">Fisik</option>
            </select>
          </div>

          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[600px] space-y-2">
              <div className="grid grid-cols-[1fr_76px_96px_62px_52px_74px] items-center gap-2.5 rounded-xl bg-[#F7F8FB] px-3.5 py-2.5 text-[11px] font-bold text-[#71717A]">
                <span>Produk</span>
                <span>Tipe</span>
                <span>Harga Jual</span>
                <span>Margin</span>
                <span>Stok</span>
                <span>Status</span>
              </div>

              {filtered.map((product) => {
                const selected = selectedId === product.id;
                const margin =
                  product.cost_price != null && product.price > 0
                    ? Math.round(((product.price - product.cost_price) / product.price) * 100)
                    : null;
                const thumb = resolveProductImage(product);

                return (
                  <div
                    key={product.id}
                    onClick={() => selectProduct(product)}
                    className={`grid cursor-pointer grid-cols-[1fr_76px_96px_62px_52px_74px] items-center gap-2.5 rounded-[14px] border px-3.5 py-3 text-xs transition-colors ${
                      selected
                        ? "border-[#D2DBFA] bg-[#EEF1FD]/75"
                        : "border-[#E8EBF1] bg-white hover:bg-[#FAFBFD]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Image
                        src={thumb}
                        alt={product.name}
                        width={40}
                        height={40}
                        unoptimized
                        className="h-10 w-10 shrink-0 rounded-xl border border-[#E8EBF1] object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#18181B]">{product.name}</p>
                        <p className="truncate text-[10px] text-[#71717A]">
                          {product.categories?.name ?? "Umum"} ·{" "}
                          <span className={product.has_warranty ? "font-semibold text-[#15803D]" : "font-semibold text-[#B45309]"}>
                            {product.has_warranty ? product.warranty_text || "Bergaransi" : "Non-Garansi"}
                          </span>
                        </p>
                      </div>
                    </div>

                    <span>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          product.product_type === "digital"
                            ? "bg-[#EEF1FD] text-[#1B2CC1]"
                            : "bg-[#F0F2F7] text-[#3F3F46]"
                        }`}
                      >
                        {product.product_type === "digital" ? "Digital" : "Fisik"}
                      </span>
                    </span>

                    <span className="font-extrabold text-[#1B2CC1] tabular-nums">{formatRupiah(product.price)}</span>

                    <span className="font-bold text-[#16A34A] tabular-nums">{margin != null ? `${margin}%` : "—"}</span>

                    <span className="font-semibold text-[#3F3F46] tabular-nums">{product.stock}</span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleActive(product);
                      }}
                      className={`pressable rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        product.is_active
                          ? "bg-[#ECFDF5] text-[#15803D]"
                          : "bg-[#F0F2F7] text-[#71717A]"
                      }`}
                    >
                      {product.is_active ? "Aktif" : "Off"}
                    </button>
                  </div>
                );
              })}
              {categories.length === 0 && (
                <div className="rounded-xl border border-dashed border-[#E8EBF1] py-8 text-center text-xs text-[#71717A]">
                  Belum ada kategori. Tambahkan kategori pertama di atas.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Create / Edit Product CRUD Editor */}
        <form
          onSubmit={handleSaveProduct}
          encType="multipart/form-data"
          className="flex flex-col gap-3.5 rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]"
        >
          {form.id && <input type="hidden" name="id" value={form.id} />}

          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#18181B]">
              {form.id ? "Edit Produk" : "Tambah Produk Baru"}
            </h2>
            <div className="flex items-center gap-2">
              {form.id && form.product_type === "digital" && (
                <button
                  type="button"
                  onClick={() => {
                    const target = products.find((p) => p.id === form.id);
                    if (target) setInventoryProduct(target);
                  }}
                  className="pressable inline-flex items-center gap-1 rounded-full bg-[#EEF1FD] px-3 py-1 text-[11px] font-bold text-[#1B2CC1] hover:bg-[#D2DBFA]"
                >
                  <KeyRound size={12} />
                  <span>Stok Akun / .txt</span>
                </button>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#ECFDF5] px-3 py-1 text-[11px] font-bold text-[#15803D]">
                <input
                  name="is_active"
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                  className="h-3.5 w-3.5 accent-[#16A34A]"
                />
                <span>{form.is_active ? "Aktif" : "Off"}</span>
              </label>
            </div>
          </div>

          {/* Photo Upload Dropzone with Live Preview */}
          <ProductImageUploader
            key={`${form.id || "new"}-${uploadResetKey}`}
            value={form.image_url}
            onUrlChange={(nextUrl) => setForm((f) => ({ ...f, image_url: nextUrl }))}
          />

          <div className="grid grid-cols-2 gap-2.5">
            <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
              <span>Nama Produk</span>
              <input
                name="name"
                required
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    name: e.target.value,
                    slug: f.id ? f.slug : slugify(e.target.value),
                  }))
                }
                placeholder="Nama produk..."
                className="input h-10 rounded-xl bg-[#F7F8FB] text-xs"
              />
            </label>
            <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
              <span>Slug URL</span>
              <input
                name="slug"
                required
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                placeholder="slug-produk"
                className="input h-10 rounded-xl bg-[#F7F8FB] font-mono text-xs"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
              <span>Kategori</span>
              <select
                name="category_id"
                required
                value={form.category_id}
                onChange={(e) => setForm((f) => ({ ...f, category_id: e.target.value }))}
                className="input h-10 rounded-xl bg-[#F7F8FB] text-xs"
              >
                <option value="">Pilih kategori</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
              <span>Tipe Produk</span>
              <select
                name="product_type"
                value={form.product_type}
                onChange={(e) => setForm((f) => ({ ...f, product_type: e.target.value as "digital" | "physical" }))}
                className="input h-10 rounded-xl bg-[#F7F8FB] text-xs"
              >
                <option value="digital">Digital (Redeem)</option>
                <option value="physical">Fisik (Ekspedisi)</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <label className="grid gap-1 text-[10px] font-semibold text-[#71717A]">
              <span>Harga Jual</span>
              <input
                name="price"
                type="text"
                inputMode="numeric"
                required
                value={form.price}
                onChange={(e) => setForm((f) => ({ ...f, price: e.target.value.replace(/[^\d]/g, "") }))}
                placeholder="45000"
                className="input h-9 rounded-xl bg-[#F7F8FB] px-2.5 font-mono text-xs"
              />
            </label>
            <label className="grid gap-1 text-[10px] font-semibold text-[#71717A]">
              <span>Harga Coret</span>
              <input
                name="compare_at_price"
                type="text"
                inputMode="numeric"
                value={form.compare_at_price}
                onChange={(e) => setForm((f) => ({ ...f, compare_at_price: e.target.value.replace(/[^\d]/g, "") }))}
                placeholder="65000"
                className="input h-9 rounded-xl bg-[#F7F8FB] px-2.5 font-mono text-xs"
              />
            </label>
            <label className="grid gap-1 text-[10px] font-semibold text-[#71717A]">
              <span>Modal</span>
              <input
                name="cost_price"
                type="text"
                inputMode="numeric"
                value={form.cost_price}
                onChange={(e) => setForm((f) => ({ ...f, cost_price: e.target.value.replace(/[^\d]/g, "") }))}
                placeholder="29000"
                className="input h-9 rounded-xl bg-[#F7F8FB] px-2.5 font-mono text-xs"
              />
            </label>
            <label className="grid gap-1 text-[10px] font-semibold text-[#71717A]">
              <span>Stok</span>
              <input
                name="stock"
                type="text"
                inputMode="numeric"
                required
                value={form.stock}
                onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value.replace(/[^\d]/g, "") }))}
                placeholder="10"
                className="input h-9 rounded-xl bg-[#F7F8FB] px-2.5 font-mono text-xs"
              />
            </label>
          </div>

          <ProductWarrantyField
            hasWarranty={form.has_warranty}
            warrantyText={form.warranty_text}
            onChange={({ has_warranty, warranty_text }) =>
              setForm((f) => ({ ...f, has_warranty, warranty_text }))
            }
          />

          <div className="grid grid-cols-2 gap-2.5">
            <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
              <span>Badge</span>
              <input
                name="badge"
                value={form.badge}
                onChange={(e) => setForm((f) => ({ ...f, badge: e.target.value }))}
                placeholder="Best Seller, Promo..."
                className="input h-9 rounded-xl bg-[#F7F8FB] text-xs"
              />
            </label>
            <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
              <span>Catatan Pengiriman</span>
              <input
                name="digital_delivery_note"
                value={form.digital_delivery_note}
                onChange={(e) => setForm((f) => ({ ...f, digital_delivery_note: e.target.value }))}
                placeholder="Dikirim otomatis setelah lunas"
                className="input h-9 rounded-xl bg-[#F7F8FB] text-xs"
              />
            </label>
          </div>

          <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
            <span>Deskripsi Produk</span>
            <textarea
              name="description"
              required
              rows={5}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Tulis keunggulan, format pengiriman akun, dan ketentuan produk..."
              className="input min-h-28 rounded-xl bg-[#F7F8FB] py-2.5 text-xs leading-5"
            />
          </label>

          <input type="hidden" name="benefits" value={form.benefits} />
          <input type="hidden" name="weight" value={form.weight} />

          <div className="flex items-center gap-2.5 pt-1">
            {form.id && (
              <button
                type="button"
                disabled={isPending}
                onClick={handleDeleteProduct}
                className="pressable inline-flex h-11 items-center gap-1.5 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-4 text-xs font-bold text-[#B91C1C] hover:bg-[#DC2626] hover:text-white"
              >
                <Trash2 size={14} />
                <span>Hapus</span>
              </button>
            )}
            <button
              type="submit"
              disabled={isPending}
              className="pressable flex h-11 flex-1 items-center justify-center rounded-full bg-[#1B2CC1] px-5 text-xs font-bold text-white hover:bg-[#142094] disabled:opacity-60"
            >
              {isPending ? "Menyimpan..." : form.id ? "Simpan Perubahan" : "Terbitkan Produk"}
            </button>
          </div>
        </form>
      </div>

      {/* Category CRUD Modal */}
      {showCatModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
        >
          <div className="tdm-pop w-full max-w-lg rounded-[26px] border border-[#E8EBF1] bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#18181B]">Kelola Kategori</h2>
              <button
                type="button"
                onClick={() => setShowCatModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F4F5F8] text-[#71717A]"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddCategory} className="mt-4 grid gap-2.5 sm:grid-cols-2">
              <input
                required
                value={catName}
                onChange={(e) => {
                  setCatName(e.target.value);
                  setCatSlug(slugify(e.target.value));
                }}
                placeholder="Nama kategori baru"
                className="input h-10 text-xs"
              />
              <input
                required
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="slug-kategori"
                className="input h-10 font-mono text-xs"
              />
              <input
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Deskripsi singkat"
                className="input h-10 text-xs sm:col-span-2"
              />
              <button
                type="submit"
                disabled={isPending}
                className="pressable h-10 rounded-full bg-[#1B2CC1] px-5 text-xs font-bold text-white sm:col-span-2"
              >
                + Tambah Kategori
              </button>
            </form>

            <div className="mt-4 max-h-60 space-y-2 overflow-y-auto">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E8EBF1] bg-[#F7F8FB] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#18181B]">{cat.name}</p>
                    <p className="font-mono text-[10px] text-[#71717A]">/{cat.slug}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat.id)}
                    className="rounded-full bg-[#FEF2F2] px-2.5 py-1 text-[10px] font-bold text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                  >
                    Hapus
                  </button>
                </div>
              ))}
              {categories.length === 0 && (
                <div className="rounded-xl border border-dashed border-[#E8EBF1] py-8 text-center text-xs text-[#71717A]">
                  Belum ada kategori. Tambahkan kategori pertama di atas.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {inventoryProduct && (
        <ProductInventoryModal
          product={inventoryProduct}
          onClose={() => setInventoryProduct(null)}
          onStockChanged={(pid, newStock) => {
            setProducts((prev) => prev.map((p) => (p.id === pid ? { ...p, stock: newStock } : p)));
            if (form.id === pid) setForm((f) => ({ ...f, stock: String(newStock) }));
          }}
        />
      )}
    </div>
  );
}
