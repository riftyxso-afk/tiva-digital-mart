import { ProductForm } from "@/components/admin/product-form";
import { fetchAllCategories } from "@/lib/admin-crm";
import { requireAdmin } from "@/lib/auth";

export default async function NewProductPage() {
  await requireAdmin();
  const categories = await fetchAllCategories();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-[#18181B]">Tambah Produk</h1>
      <ProductForm categories={categories} />
    </div>
  );
}
