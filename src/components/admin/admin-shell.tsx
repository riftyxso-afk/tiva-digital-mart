"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton, UserButton } from "@clerk/nextjs";
import {
  Bell,
  Boxes,
  ExternalLink,
  HelpCircle,
  LayoutGrid,
  LogOut,
  Megaphone,
  MessageSquare,
  Moon,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Sun,
  Ticket,
  Users,
} from "lucide-react";

const navItems = [
  { key: "overview", label: "Overview", href: "/admin", icon: LayoutGrid },
  { key: "crm", label: "CRM", href: "/admin/crm", icon: Users },
  { key: "live-chat", label: "Live Chat", href: "/admin/live-chat", icon: MessageSquare },
  { key: "orders", label: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { key: "products", label: "Products", href: "/admin/products", icon: Package },
  { key: "supplier", label: "Supplier", href: "/admin/supplier", icon: Boxes },
  { key: "popups", label: "Popups", href: "/admin/promo-popups", icon: Megaphone },
  { key: "promos", label: "Promos", href: "/admin/promo-codes", icon: Ticket },
  { key: "settings", label: "Settings", href: "/admin/settings", icon: Settings },
];

const mobileBottomNavKeys = ["overview", "orders", "live-chat", "popups", "products"] as const;

function isRouteActive(pathname: string, key: string) {
  if (key === "overview") return pathname === "/admin";
  if (key === "crm") return pathname.startsWith("/admin/crm");
  if (key === "live-chat") return pathname.startsWith("/admin/live-chat");
  if (key === "orders") return pathname.startsWith("/admin/orders");
  if (key === "products") return pathname.startsWith("/admin/products") || pathname.startsWith("/admin/categories");
  if (key === "supplier") return pathname.startsWith("/admin/supplier");
  if (key === "popups") return pathname.startsWith("/admin/promo-popups");
  if (key === "promos") return pathname.startsWith("/admin/promo-codes");
  if (key === "settings") return pathname.startsWith("/admin/settings") || pathname.startsWith("/admin/payments");
  return false;
}

export function AdminShell({
  userEmail,
  userName,
  children,
}: {
  userEmail: string;
  userName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  if (pathname === "/admin/login") return <>{children}</>;

  return (
    <div className="min-h-screen bg-[#F4F5F8] pb-20 text-[#18181B] lg:pb-6">
      <div className="mx-auto max-w-[1440px] px-3.5 py-4 sm:px-6 sm:py-5 lg:px-7">
        {/* Floating Top Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand Lockup */}
          <Link href="/admin" className="group flex items-center gap-2.5">
            <span className="h-9 w-9 overflow-hidden rounded-[10px] bg-[#1B2CC1] shadow-[0_6px_16px_rgba(27,44,193,0.28)] ring-1 ring-black/10 transition-transform group-hover:scale-105">
              <Image
                src="/images/crestt-logo.png"
                alt="Crestt CRM"
                width={36}
                height={36}
                unoptimized
                className="h-full w-full object-cover"
              />
            </span>
            <span className="text-[18px] font-extrabold tracking-tight">
              <span className="text-[#1B2CC1]">Crestt</span>{" "}
              <span className="text-[#18181B]">CRM</span>
            </span>
          </Link>

          {/* Center Floating White Nav Pill */}
          <nav
            aria-label="Admin navigation"
            className="no-scrollbar order-3 flex w-full items-center gap-1 overflow-x-auto rounded-full border border-[#E8EBF1] bg-white p-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] lg:order-2 lg:w-auto"
          >
            {navItems.map((item) => {
              const active = isRouteActive(pathname, item.key);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`pressable shrink-0 rounded-full px-4 py-2 text-[13px] transition-colors ${
                    active
                      ? "bg-[#18181B] font-bold text-white"
                      : "font-medium text-[#71717A] hover:bg-[#F4F5F8] hover:text-[#18181B]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Utility & Clerk Profile Pills */}
          <div className="order-2 flex items-center gap-2 lg:order-3 sm:gap-2.5">
            <Link
              href="/"
              aria-label="Buka storefront"
              title="Buka Storefront"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E8EBF1] bg-white text-[#3F3F46] shadow-[0_2px_10px_rgba(15,23,42,0.04)] hover:text-[#1B2CC1] sm:hidden"
            >
              <ExternalLink size={16} />
            </Link>
            <div className="hidden items-center gap-1 rounded-full border border-[#E8EBF1] bg-white px-2 py-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)] sm:flex">
              <Link
                href="/admin/products"
                aria-label="Cari produk"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#3F3F46] hover:bg-[#F4F5F8] hover:text-[#1B2CC1]"
              >
                <Search size={15} />
              </Link>
              <Link
                href="/admin/orders"
                aria-label="Notifikasi order"
                className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF1FD] text-[#1B2CC1]"
              >
                <Bell size={15} />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#1B2CC1] ring-2 ring-white" />
              </Link>
              <Link
                href="/"
                aria-label="Buka storefront"
                title="Buka Storefront"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#3F3F46] hover:bg-[#F4F5F8] hover:text-[#1B2CC1]"
              >
                <ExternalLink size={15} />
              </Link>
            </div>

            <div className="flex items-center gap-2.5 rounded-full border border-[#E8EBF1] bg-white py-1.5 pl-2 pr-4 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "h-8 w-8",
                  },
                }}
              />
              <span className="hidden leading-tight sm:block">
                <span className="block max-w-[130px] truncate text-xs font-bold text-[#18181B]">{userName}</span>
                <span className="block max-w-[140px] truncate text-[10px] text-[#71717A]">{userEmail}</span>
              </span>
            </div>
          </div>
        </header>

        {/* Body Layout: Floating Left Icon Rail + Main Workspace */}
        <div className="mt-5 flex items-start gap-5">
          {/* Floating Left Vertical Icon Rail */}
          <aside className="sticky top-5 hidden w-[52px] shrink-0 flex-col items-center justify-between gap-4 lg:flex lg:min-h-[calc(100vh-116px)]">
            <div className="flex flex-col items-center gap-4">
              <div className="flex flex-col items-center gap-1.5 rounded-full border border-[#E8EBF1] bg-white p-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F0F2F7] text-[#18181B]">
                  <Sun size={15} />
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-full text-[#A1A1AA]">
                  <Moon size={15} />
                </span>
              </div>

              <div className="flex flex-col items-center gap-1.5 rounded-full border border-[#E8EBF1] bg-white p-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = isRouteActive(pathname, item.key);
                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      title={item.label}
                      aria-label={item.label}
                      className={`pressable flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                        active
                          ? "bg-[#18181B] text-white shadow-xs"
                          : "text-[#71717A] hover:bg-[#F4F5F8] hover:text-[#1B2CC1]"
                      }`}
                    >
                      <Icon size={16} />
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col items-center gap-1.5 rounded-full border border-[#E8EBF1] bg-white p-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
              <Link
                href="/#faq"
                title="Bantuan"
                aria-label="Bantuan"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#71717A] hover:bg-[#F4F5F8] hover:text-[#18181B]"
              >
                <HelpCircle size={16} />
              </Link>
              <SignOutButton redirectUrl="/">
                <button
                  type="button"
                  title="Logout"
                  aria-label="Logout"
                  className="pressable flex h-9 w-9 items-center justify-center rounded-full text-[#DC2626] hover:bg-[#FEF2F2]"
                >
                  <LogOut size={16} />
                </button>
              </SignOutButton>
            </div>
          </aside>

          {/* Main Workspace Area */}
          <div className="min-w-0 flex-1">{children}</div>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi cepat admin mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E8EBF1] bg-white/95 px-2 pb-[calc(0.45rem+env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {mobileBottomNavKeys.map((key) => {
            const item = navItems.find((n) => n.key === key);
            if (!item) return null;
            const Icon = item.icon;
            const active = isRouteActive(pathname, item.key);
            return (
              <Link
                key={item.key}
                href={item.href}
                className={`pressable flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition-colors ${
                  active ? "bg-[#EEF1FD] text-[#1B2CC1]" : "text-[#71717A] hover:text-[#18181B]"
                }`}
              >
                <Icon size={17} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
