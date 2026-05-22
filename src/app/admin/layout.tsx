import Link from "next/link";
import { logoutAction } from "@/lib/actions/admin";
import { createClient } from "@/lib/supabase/server";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return children;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-white/10 bg-white/5 p-4">
        <div><p className="text-sm text-sky-300">Admin Panel</p><h1 className="text-xl font-black">Tiva Digital Mart</h1></div>
        <nav className="flex flex-wrap gap-2 text-sm"><Link href="/admin" className="rounded-full bg-white/10 px-4 py-2">Dashboard</Link><Link href="/admin/products" className="rounded-full bg-white/10 px-4 py-2">Produk</Link><Link href="/admin/orders" className="rounded-full bg-white/10 px-4 py-2">Order</Link><Link href="/admin/categories" className="rounded-full bg-white/10 px-4 py-2">Kategori</Link><Link href="/admin/settings" className="rounded-full bg-white/10 px-4 py-2">Settings</Link><Link href="/admin/payments" className="rounded-full bg-white/10 px-4 py-2">Payments</Link><Link href="/admin/promo-popups" className="rounded-full bg-white/10 px-4 py-2">Popup</Link><Link href="/admin/promo-codes" className="rounded-full bg-white/10 px-4 py-2">Promo</Link><form action={logoutAction}><button className="rounded-full bg-red-500/20 px-4 py-2 text-red-100">Logout</button></form></nav>
      </div>
      {children}
    </div>
  );
}
