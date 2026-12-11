import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { clerkAppearance } from "@/lib/clerk-appearance";

export default function SignInPage() {
  return (
    <AuthShell
      kicker="Kelola & belanja lebih cepat"
      headlineLine1="Speed up your work"
      headlineLine2="with Crestt Digital"
      title="Get Started Now"
      subtitle="Masuk ke akun kamu untuk mengakses katalog, melacak pesanan, atau membuka Admin CRM."
    >
      <Suspense fallback={<div className="h-80 animate-pulse rounded-2xl bg-[#F4F5F8]" />}>
        <SignIn
          routing="path"
          path="/sign-in"
          signUpUrl="/sign-up"
          appearance={clerkAppearance}
        />
      </Suspense>
    </AuthShell>
  );
}
