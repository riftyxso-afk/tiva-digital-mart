import Link from "next/link";
import { cn } from "@/lib/utils";

export function Button({ className, type = "button", ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={cn("min-h-11 rounded-lg bg-[#307FE2] px-4 py-2 font-bold text-white transition hover:bg-[#2C77D2] hover:shadow-[rgba(34,34,34,0.14)_0_4px_12px_0] disabled:cursor-not-allowed disabled:bg-[#E2E2E2] disabled:text-[#909090]", className)} {...props} />;
}

export function LinkButton({ className, href, children }: { className?: string; href: string; children: React.ReactNode }) {
  return <Link href={href} className={cn("inline-flex min-h-11 items-center justify-center rounded-lg bg-[#307FE2] px-4 py-2 font-bold text-white transition hover:bg-[#2C77D2] hover:shadow-[rgba(34,34,34,0.14)_0_4px_12px_0]", className)}>{children}</Link>;
}
