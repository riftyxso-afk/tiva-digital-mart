"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Show, UserButton, useAuth } from "@clerk/nextjs";
import {
  CheckCircle2,
  LayoutDashboard,
  PackageSearch,
  Search,
  ShoppingCart,
  Sparkles,
  Ticket,
} from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { isValidImageUrl } from "@/lib/image";
import type { SiteSettings } from "@/types/store";

function splitBrandName(name: string) {
  const trimmed = (name || "Crestt Digital").trim();
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) {
    return { first: parts[0], rest: ` ${parts.slice(1).join(" ")}` };
  }
  const mid = Math.ceil(trimmed.length / 2);
  return { first: trimmed.slice(0, mid), rest: trimmed.slice(mid) };
}

export function Navbar({ settings }: { settings: SiteSettings }) {
  const { count, lastAddedAt, lastAddedName } = useCart();
  const { isSignedIn } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const logoSrc = isValidImageUrl(settings.logoUrl) ? settings.logoUrl : "/images/crestt-logo.png";
  const brand = splitBrandName(settings.brandText);

  useEffect(() => {
    if (!lastAddedAt) return;
    const showTimer = window.setTimeout(() => setShowToast(true), 0);
    const hideTimer = window.setTimeout(() => setShowToast(false), 2200);
    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
    };
  }, [lastAddedAt]);

  useEffect(() => {
    if (!isSignedIn) return;
    let active = true;
    fetch("/api/auth/admin-status")
      .then((res) => (res.ok ? res.json() : { isAdmin: false }))
      .then((data: { isAdmin?: boolean }) => {
        if (active) setIsAdmin(Boolean(data.isAdmin));
      })
      .catch(() => {
        if (active) setIsAdmin(false);
      });
    return () => {
      active = false;
    };
  }, [isSignedIn]);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-md">
      <div className="section-shell flex h-[64px] items-center gap-2 sm:h-[68px] md:gap-6">
        <Link href="/" className="group flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="relative h-8 w-8 overflow-hidden rounded-[9px] bg-[#1B2CC1] shadow-[0_4px_12px_rgba(27,44,193,0.28)] ring-1 ring-black/10 sm:h-9 sm:w-9 sm:rounded-[10px]">
            <Image
              src={logoSrc}
              alt={settings.brandText}
              width={36}
              height={36}
              unoptimized
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
            />
          </div>
          <span className="text-[15px] font-extrabold tracking-tight sm:text-[19px]">
            <span className="text-[#1B2CC1]">{brand.first}</span>
            <span className="text-[#1B1C1C]">{brand.rest}</span>
          </span>
        </Link>

        <form
          action="/products"
          className="hidden flex-1 items-center overflow-hidden rounded-lg border border-[#E2E6EE] bg-[#F4F6FA] transition-colors focus-within:border-[#1B2CC1] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1B2CC1]/15 md:flex md:max-w-[560px] lg:mx-auto"
        >
          <input
            name="q"
            placeholder="Cari produk digital, prompt AI, template, setup aesthetic..."
            className="h-10 w-full bg-transparent px-4 text-sm text-[#1B1C1C] outline-none placeholder:text-[#94A3B8]"
          />
          <button
            type="submit"
            aria-label="Cari produk"
            className="pressable flex h-10 w-11 shrink-0 items-center justify-center bg-[#1B2CC1] text-white hover:bg-[#16239E]"
          >
            <Search size={17} strokeWidth={2.2} />
          </button>
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Link
            href="/cart"
            aria-label="Keranjang belanja"
            className="pressable relative inline-flex h-9 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-sm font-semibold text-[#1B1C1C] hover:border-[#1B2CC1]/40 hover:bg-[#F8F9FC] sm:h-10 sm:px-3.5"
          >
            <ShoppingCart size={16} className="text-[#434653]" />
            <span className="hidden sm:inline">Keranjang</span>
            {count > 0 && (
              <span
                key={`${count}-${lastAddedAt}`}
                className="tdm-pop inline-flex min-w-5 items-center justify-center rounded-full bg-[#1B2CC1] px-1.5 py-0.5 text-[11px] font-bold leading-none text-white tabular-nums"
              >
                {count}
              </span>
            )}
          </Link>

          <Link
            href="/track-order"
            className="pressable hidden h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-[#434653] hover:bg-[#F4F6FA] hover:text-[#1B2CC1] lg:inline-flex"
          >
            <PackageSearch size={15} />
            <span>Track Order</span>
          </Link>

          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("tiva-open-chat"))}
            className="pressable hidden h-10 items-center gap-1.5 rounded-lg border border-[#DCE2F8] bg-[#EEF1FD] px-3 text-sm font-bold text-[#1B2CC1] hover:bg-[#DCE2F8] lg:inline-flex"
          >
            <Sparkles size={14} />
            <span>CS AI</span>
          </button>

          <Link
            href="/redeem"
            className="pressable hidden h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-[#434653] hover:bg-[#F4F6FA] hover:text-[#1B2CC1] xl:inline-flex"
          >
            <Ticket size={15} />
            <span>Redeem</span>
          </Link>

          <Show when="signed-out">
            <Link
              href="/sign-in"
              className="pressable inline-flex h-9 items-center rounded-lg px-2 text-xs font-semibold text-[#434653] hover:bg-[#F4F6FA] hover:text-[#1B2CC1] sm:h-10 sm:px-3 sm:text-sm"
            >
              Masuk
            </Link>

            <Link
              href="/sign-up"
              className="pressable inline-flex h-9 items-center rounded-lg bg-[#1B2CC1] px-3 text-xs font-semibold text-white hover:bg-[#16239E] sm:h-10 sm:px-4 sm:text-sm"
            >
              Daftar
            </Link>
          </Show>

          <Show when="signed-in">
            {isSignedIn && isAdmin && (
              <Link
                href="/admin"
                className="pressable inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D2DBFA] bg-[#EEF1FD] px-3 text-xs font-bold text-[#1B2CC1] hover:bg-[#D2DBFA]"
              >
                <LayoutDashboard size={14} />
                <span className="hidden sm:inline">Admin CRM</span>
              </Link>
            )}
            <div className="flex h-10 items-center pl-1">
              <UserButton
                appearance={{
                  elements: {
                    avatarBox: "h-9 w-9 ring-2 ring-[#EEF1FD]",
                  },
                }}
              />
            </div>
          </Show>
        </div>
      </div>

      <div className="section-shell space-y-2 pb-3 md:hidden">
        <form
          action="/products"
          className="flex items-center overflow-hidden rounded-lg border border-[#E2E6EE] bg-[#F4F6FA] focus-within:border-[#1B2CC1] focus-within:bg-white"
        >
          <input
            name="q"
            placeholder="Cari produk digital, prompt AI, setup..."
            className="h-10 w-full bg-transparent px-3.5 text-sm text-[#1B1C1C] outline-none placeholder:text-[#94A3B8]"
          />
          <button
            type="submit"
            aria-label="Cari produk"
            className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#1B2CC1] text-white"
          >
            <Search size={16} />
          </button>
        </form>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <Link
            href="/track-order"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E2E6EE] bg-white px-3 py-1.5 text-xs font-bold text-[#434653]"
          >
            <PackageSearch size={13} className="text-[#1B2CC1]" />
            <span>Track Order</span>
          </Link>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("tiva-open-chat"))}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#DCE2F8] bg-[#EEF1FD] px-3 py-1.5 text-xs font-bold text-[#1B2CC1]"
          >
            <Sparkles size={13} />
            <span>Crestt CS AI</span>
          </button>
          <Link
            href="/redeem"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E2E6EE] bg-white px-3 py-1.5 text-xs font-bold text-[#434653]"
          >
            <Ticket size={13} className="text-[#1B2CC1]" />
            <span>Redeem Token</span>
          </Link>
        </div>
      </div>

      {showToast && (
        <div
          role="status"
          aria-live="polite"
          className="tdm-slide-in absolute right-4 top-full mt-2.5 flex max-w-xs items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-semibold text-[#1B1C1C] shadow-[0_12px_28px_rgba(15,23,42,0.12)]"
        >
          <CheckCircle2 className="shrink-0 text-[#16A34A]" size={18} />
          <span className="truncate">{lastAddedName} masuk keranjang</span>
        </div>
      )}
    </header>
  );
}
