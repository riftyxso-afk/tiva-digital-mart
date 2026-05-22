import { ProductForm } from "@/components/admin/product-form";
import { createClient } from "@/lib/supabase/server";

export default async function NewProductPage() {
  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("*").order("name");
  return <div><h1 className="mb-6 text-3xl font-black">Tambah Produk</h1><ProductForm categories={categories ?? []} /></div>;
}
