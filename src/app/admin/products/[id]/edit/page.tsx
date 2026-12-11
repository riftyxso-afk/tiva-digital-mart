import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { fetchAllCategories, fetchProductById } from "@/lib/admin-crm";
import { requireAdmin } from "@/lib/auth";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const [categories, product] = await Promise.all([fetchAllCategories(), fetchProductById(id)]);
  if (!product) notFound();

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-[#18181B]">Edit Produk</h1>
      <ProductForm categories={categories} product={product} />
    </div>
  );
}
