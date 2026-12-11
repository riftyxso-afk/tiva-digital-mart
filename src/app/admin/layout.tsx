import Link from "next/link";
import { SignOutButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { ShieldAlert } from "lucide-react";
import { AdminShell } from "@/components/admin/admin-shell";
import { getCurrentSession } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await auth.protect();
  const session = await getCurrentSession();

  if (!session || !session.isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F5F8] px-4 py-12">
        <div className="w-full max-w-md rounded-[26px] border border-[#E8EBF1] bg-white p-8 text-center shadow-[0_14px_40px_rgba(15,23,42,0.06)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]">
            <ShieldAlert size={26} />
          </div>
          <h1 className="mt-4 text-xl font-extrabold text-[#18181B]">Akses Admin Ditolak</h1>
          <p className="mt-2 text-sm leading-6 text-[#71717A]">
            Akun <b className="text-[#18181B]">{session?.email || "saat ini"}</b> tidak memiliki izin akses ke halaman admin Crestt Digital.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <SignOutButton redirectUrl="/sign-in?redirect_url=/admin">
              <button
                type="button"
                className="pressable flex h-11 w-full items-center justify-center rounded-xl bg-[#1B2CC1] text-sm font-bold text-white hover:bg-[#16239E]"
              >
                Ganti Akun Admin
              </button>
            </SignOutButton>
            <Link
              href="/"
              className="pressable flex h-11 w-full items-center justify-center rounded-xl border border-[#E8EBF1] bg-white text-sm font-semibold text-[#3F3F46] hover:bg-[#F7F8FB]"
            >
              Kembali ke Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminShell userEmail={session.email} userName={session.fullName}>
      {children}
    </AdminShell>
  );
}
