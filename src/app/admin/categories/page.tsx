import { deleteCategoryAction, upsertCategoryAction } from "@/lib/actions/admin";
import { createClient } from "@/lib/supabase/server";

export default async function AdminCategoriesPage() {
  const supabase = await createClient();
  const { data: categories } = await supabase.from("categories").select("*").order("name");
  return <div><h1 className="mb-6 text-3xl font-black">Kategori</h1><form action={upsertCategoryAction} className="glass-card mb-6 grid gap-3 rounded-3xl p-5 md:grid-cols-3"><input name="name" placeholder="Nama kategori" className="input" required /><input name="slug" placeholder="slug-kategori" className="input" required /><input name="description" placeholder="Deskripsi" className="input" /><button className="rounded-full bg-sky-400 px-5 py-3 font-bold text-slate-950 md:col-span-3">Tambah Kategori</button></form><div className="grid gap-3">{categories?.map((category) => <div key={category.id} className="glass-card rounded-2xl p-4"><form action={upsertCategoryAction} className="grid gap-3 md:grid-cols-[1fr_1fr_2fr_auto_auto]"><input type="hidden" name="id" value={category.id} /><input name="name" defaultValue={category.name} className="input" /><input name="slug" defaultValue={category.slug} className="input" /><input name="description" defaultValue={category.description ?? ""} className="input" /><button className="rounded-full bg-white/10 px-4 py-2">Simpan</button><button formAction={deleteCategoryAction} className="rounded-full bg-red-500/20 px-4 py-2 text-red-100">Hapus</button></form></div>)}</div></div>;
}
