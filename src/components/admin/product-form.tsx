import Image from "next/image";
import { upsertProductAction } from "@/lib/actions/admin";
import { resolveProductImage } from "@/lib/image";
import type { Category, Product } from "@/types/store";

export function ProductForm({ product, categories }: { product?: Product | null; categories: Category[] }) {
  const imageSrc = product ? resolveProductImage(product) : null;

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

      <div className="grid gap-4 md:grid-cols-4">
        <input name="price" type="number" defaultValue={product?.price} placeholder="Harga jual" className="input" required />
        <input name="compare_at_price" type="number" defaultValue={product?.compare_at_price ?? ""} placeholder="Harga coret" className="input" />
        <input name="cost_price" type="number" defaultValue={product?.cost_price ?? ""} placeholder="Harga modal" className="input" />
        <input name="stock" type="number" defaultValue={product?.stock ?? 0} placeholder="Stok" className="input" />
      </div>

      <input name="weight" type="number" defaultValue={product?.weight ?? ""} placeholder="Berat gram" className="input" />
      <textarea name="description" defaultValue={product?.description ?? ""} placeholder="Deskripsi" className="input min-h-28" required />
      <textarea name="benefits" defaultValue={product?.benefits?.join("\n") ?? ""} placeholder="Benefit produk, satu per baris" className="input min-h-24" />

      <div className="grid gap-4 md:grid-cols-[160px_1fr]">
        <div className="overflow-hidden rounded-xl border border-[#EAECEF] bg-[#F8F9FC]">
          {imageSrc ? (
            <Image
              src={imageSrc}
              alt={product?.name ?? "Gambar produk"}
              width={320}
              height={320}
              unoptimized
              className="h-40 w-full object-cover"
            />
          ) : (
            <div className="flex h-40 items-center justify-center text-xs font-bold text-[#94A3B8]">
              Preview Gambar
            </div>
          )}
        </div>
        <div className="grid gap-3">
          <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
            <span>Upload gambar produk</span>
            <input name="image_file" type="file" accept="image/*" className="input py-2" />
          </label>
          <input name="image_url" defaultValue={product?.image_url ?? ""} placeholder="Atau isi URL gambar manual" className="input" />
        </div>
      </div>

      <input name="badge" defaultValue={product?.badge ?? ""} placeholder="Badge: Promo, Best Seller" className="input" />
      <input name="supplier_link" defaultValue={product?.supplier_link ?? ""} placeholder="Link supplier (admin only)" className="input" />

      <div className="grid gap-4 md:grid-cols-2">
        <input name="digital_file_link" defaultValue={product?.digital_file_link ?? ""} placeholder="Link file digital" className="input" />
        <input name="digital_delivery_note" defaultValue={product?.digital_delivery_note ?? ""} placeholder="Instruksi pengiriman digital" className="input" />
      </div>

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
