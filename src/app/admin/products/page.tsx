import Link from "next/link";
import { deleteProductAction, toggleProductAction } from "@/lib/actions/admin";
import { formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const params = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("products").select("*, categories(*)").order("created_at", { ascending: false });
  if (params.q) query = query.ilike("name", `%${params.q}%`);
  const { data: products } = await query;

  return <div><div className="mb-6 flex items-center justify-between gap-3"><h1 className="text-3xl font-black">Produk</h1><Link href="/admin/products/new" className="rounded-full bg-sky-400 px-5 py-3 font-bold text-slate-950">Tambah Produk</Link></div><form className="mb-4"><input name="q" defaultValue={params.q} placeholder="Search produk" className="input max-w-md" /></form><div className="overflow-x-auto rounded-3xl border border-white/10"><table className="w-full min-w-[900px] text-sm"><thead className="bg-white/10 text-left"><tr><th className="p-3">Nama produk</th><th>Kategori</th><th>Jenis</th><th>Harga jual</th><th>Harga modal</th><th>Stok</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{products?.map((product) => <tr key={product.id} className="border-t border-white/10"><td className="p-3 font-semibold">{product.name}</td><td>{product.categories?.name}</td><td>{product.product_type}</td><td>{formatRupiah(product.price)}</td><td>{product.cost_price ? formatRupiah(product.cost_price) : "-"}</td><td>{product.stock}</td><td>{product.is_active ? "Aktif" : "Nonaktif"}</td><td><div className="flex gap-2"><Link href={`/admin/products/${product.id}/edit`} className="rounded-full bg-white/10 px-3 py-2">Edit</Link><form action={toggleProductAction}><input type="hidden" name="id" value={product.id} /><input type="hidden" name="is_active" value={String(product.is_active)} /><button className="rounded-full bg-white/10 px-3 py-2">Toggle</button></form><form action={deleteProductAction}><input type="hidden" name="id" value={product.id} /><button className="rounded-full bg-red-500/20 px-3 py-2 text-red-100">Delete</button></form></div></td></tr>)}</tbody></table></div></div>;
}
