import Link from "next/link";
import { cn } from "@/lib/utils";

export function Button({ className, type = "button", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cn(
        "pressable inline-flex min-h-11 items-center justify-center rounded-xl bg-[#1B2CC1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#16239E] disabled:cursor-not-allowed disabled:bg-[#E2E8F0] disabled:text-[#94A3B8]",
        className,
      )}
      {...props}
    />
  );
}

export function LinkButton({ className, href, children }: { className?: string; href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "pressable inline-flex min-h-11 items-center justify-center rounded-xl bg-[#1B2CC1] px-4 py-2 text-sm font-semibold text-white hover:bg-[#16239E]",
        className,
      )}
    >
      {children}
    </Link>
  );
}
