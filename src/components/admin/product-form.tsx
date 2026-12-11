import { ProductImageUploader } from "@/components/admin/product-image-uploader";
import { ProductWarrantyField } from "@/components/admin/product-warranty-field";
import { upsertProductAction } from "@/lib/actions/admin";
import type { Category, Product } from "@/types/store";

export function ProductForm({ product, categories }: { product?: Product | null; categories: Category[] }) {
  async function handleSubmit(formData: FormData) {
    "use server";
    await upsertProductAction(formData);
  }

  return (
    <form
      action={handleSubmit}
      className="grid gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-6"
      encType="multipart/form-data"
    >
      {product?.id && <input type="hidden" name="id" value={product.id} />}

      <ProductImageUploader key={product?.id ?? "new"} initialUrl={product?.image_url ?? ""} />

      <div className="grid gap-4 md:grid-cols-2">
        <input name="name" defaultValue={product?.name} placeholder="Nama produk" className="input" required />
        <input name="slug" defaultValue={product?.slug} placeholder="Slug" className="input" required />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <select name="category_id" defaultValue={product?.category_id ?? ""} className="input" required>
          <option value="">Pilih kategori</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <select name="product_type" defaultValue={product?.product_type ?? "digital"} className="input">
          <option value="digital">Digital</option>
          <option value="physical">Fisik</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <input name="price" type="text" inputMode="numeric" defaultValue={product?.price} placeholder="Harga jual" className="input" required />
        <input name="compare_at_price" type="text" inputMode="numeric" defaultValue={product?.compare_at_price ?? ""} placeholder="Harga coret" className="input" />
        <input name="cost_price" type="text" inputMode="numeric" defaultValue={product?.cost_price ?? ""} placeholder="Harga modal" className="input" />
        <input name="stock" type="text" inputMode="numeric" defaultValue={product?.stock ?? 0} placeholder="Stok" className="input" />
      </div>

      <input name="weight" type="text" inputMode="numeric" defaultValue={product?.weight ?? ""} placeholder="Berat gram (khusus produk fisik)" className="input" />
      <textarea name="description" defaultValue={product?.description ?? ""} placeholder="Deskripsi produk" className="input min-h-32 py-2.5" required />
      <textarea name="benefits" defaultValue={product?.benefits?.join("\n") ?? ""} placeholder="Benefit produk, satu per baris" className="input min-h-24 py-2.5" />

      <ProductWarrantyField
        key={`warranty-${product?.id ?? "new"}`}
        initialHasWarranty={product?.has_warranty ?? false}
        initialWarrantyText={product?.warranty_text ?? ""}
      />

      <div className="grid gap-4 md:grid-cols-2">
        <input name="badge" defaultValue={product?.badge ?? ""} placeholder="Badge: Promo, Best Seller" className="input" />
        <input name="digital_delivery_note" defaultValue={product?.digital_delivery_note ?? ""} placeholder="Catatan / instruksi pengiriman digital" className="input" />
      </div>

      <input name="supplier_link" defaultValue={product?.supplier_link ?? ""} placeholder="Link supplier (opsional, khusus admin)" className="input" />

      <label className="flex items-center gap-2.5 text-sm font-semibold text-[#1B1C1C]">
        <input name="is_active" type="checkbox" defaultChecked={product?.is_active ?? true} className="h-4 w-4 accent-[#1B2CC1]" />
        <span>Aktif di katalog</span>
      </label>

      <button
        type="submit"
        className="pressable h-11 w-fit rounded-xl bg-[#1B2CC1] px-6 text-sm font-bold text-white hover:bg-[#16239E]"
      >
        Simpan Produk
      </button>
    </form>
  );
}
