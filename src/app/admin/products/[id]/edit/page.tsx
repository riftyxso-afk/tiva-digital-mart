import { ProductForm } from "@/components/admin/product-form";
import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/types/store";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: categories }, { data: product }] = await Promise.all([
    supabase.from("categories").select("*").order("name"),
    supabase.from("products").select("*").eq("id", id).single(),
  ]);
  return <div><h1 className="mb-6 text-3xl font-black">Edit Produk</h1><ProductForm categories={categories ?? []} product={product as Product} /></div>;
}
