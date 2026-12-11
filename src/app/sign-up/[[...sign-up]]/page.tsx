import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { clerkAppearance } from "@/lib/clerk-appearance";

export default function SignUpPage() {
  return (
    <AuthShell
      kicker="Mulai perjalanan digitalmu"
      headlineLine1="Upgrade setup &"
      headlineLine2="kontenmu hari ini"
      title="Buat Akun Baru"
      subtitle="Daftar gratis untuk melacak pesanan, menikmati promo, & klaim produk digital instan."
    >
      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-[#F4F5F8]" />}>
        <SignUp
          routing="path"
          path="/sign-up"
          signInUrl="/sign-in"
          appearance={clerkAppearance}
        />
      </Suspense>
    </AuthShell>
  );
}
