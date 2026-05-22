import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export default async function AdminDashboardPage() {
  const supabase = await createClient();
  const [{ count: products }, { count: orders }, { count: pending }, { data: paidOrders }, { data: recent }, { data: latestProducts }] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }),
    supabase.from("orders").select("id", { count: "exact", head: true }),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("order_status", "pending"),
    supabase.from("orders").select("total").eq("payment_status", "paid"),
    supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(5),
    supabase.from("products").select("*").order("created_at", { ascending: false }).limit(5),
  ]);
  const omzet = (paidOrders ?? []).reduce((sum, order) => sum + order.total, 0);
  const cards = [["Total produk", products ?? 0], ["Total order", orders ?? 0], ["Order pending", pending ?? 0], ["Estimasi omzet", formatRupiah(omzet)], ["Total order paid", paidOrders?.length ?? 0]];

  return <div><div className="grid gap-4 md:grid-cols-5">{cards.map(([label, value]) => <div key={label} className="glass-card rounded-3xl p-5"><p className="text-sm text-slate-300">{label}</p><p className="mt-2 text-2xl font-black">{value}</p></div>)}</div><div className="mt-8 grid gap-6 lg:grid-cols-2"><div className="glass-card rounded-3xl p-6"><h2 className="text-xl font-black">Recent orders</h2>{recent?.map((order) => <p key={order.id} className="mt-3 flex justify-between text-sm text-slate-300"><span>{order.order_number} - {order.customer_name}</span><span>{formatRupiah(order.total)}</span></p>)}</div><div className="glass-card rounded-3xl p-6"><h2 className="text-xl font-black">Produk terbaru</h2>{latestProducts?.map((product) => <p key={product.id} className="mt-3 text-sm text-slate-300">{product.name}</p>)}</div></div><div className="mt-8 flex flex-wrap gap-3"><Link href="/admin/products/new" className="rounded-full bg-sky-400 px-5 py-3 font-bold text-slate-950">Tambah Produk</Link><Link href="/admin/orders" className="rounded-full bg-white/10 px-5 py-3 font-bold">Lihat Order</Link><Link href="/admin/categories" className="rounded-full bg-white/10 px-5 py-3 font-bold">Kelola Kategori</Link></div></div>;
}
