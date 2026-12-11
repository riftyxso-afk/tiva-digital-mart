"use client";

import Link from "next/link";
import { useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Cpu,
  Gamepad2,
  Gift,
  Layers,
  LayoutGrid,
  Monitor,
  Percent,
  Sparkles,
  Ticket,
  Wand2,
} from "lucide-react";
import type { Category } from "@/types/store";

type CategoryShortcut = {
  key: string;
  label: string;
  href: string;
  icon: "sparkles" | "monitor" | "gamepad" | "wand" | "gift" | "percent" | "cpu" | "ticket" | "layers" | "grid";
};

function renderIcon(icon: CategoryShortcut["icon"]) {
  const props = { size: 20, strokeWidth: 2 };
  switch (icon) {
    case "sparkles":
      return <Sparkles {...props} />;
    case "monitor":
      return <Monitor {...props} />;
    case "gamepad":
      return <Gamepad2 {...props} />;
    case "wand":
      return <Wand2 {...props} />;
    case "gift":
      return <Gift {...props} />;
    case "percent":
      return <Percent {...props} />;
    case "cpu":
      return <Cpu {...props} />;
    case "ticket":
      return <Ticket {...props} />;
    case "layers":
      return <Layers {...props} />;
    default:
      return <LayoutGrid {...props} />;
  }
}

function pickCategoryIcon(slug: string, index: number): CategoryShortcut["icon"] {
  if (slug.includes("digital") || slug.includes("ai")) return "sparkles";
  if (slug.includes("setup") || slug.includes("aesthetic")) return "monitor";
  if (slug.includes("gaming") || slug.includes("game")) return "gamepad";
  if (slug.includes("creator") || slug.includes("tool")) return "wand";
  if (slug.includes("bundle") || slug.includes("promo")) return "gift";
  const cycle: CategoryShortcut["icon"][] = ["sparkles", "monitor", "gamepad", "wand", "gift", "cpu", "layers"];
  return cycle[index % cycle.length];
}

export function CategoryStrip({ categories }: { categories: Category[] }) {
  const railRef = useRef<HTMLDivElement>(null);

  const dbItems: CategoryShortcut[] = categories.map((cat, idx) => ({
    key: cat.id,
    label: cat.name,
    href: `/products?category=${encodeURIComponent(cat.slug)}`,
    icon: pickCategoryIcon(cat.slug, idx),
  }));

  const utilityShortcuts: CategoryShortcut[] = [
    { key: "promo", label: "Flash Promo", href: "/products?sort=promo", icon: "percent" },
    { key: "terbaru", label: "Terbaru", href: "/products?sort=terbaru", icon: "cpu" },
    { key: "termurah", label: "Termurah", href: "/products?sort=termurah", icon: "layers" },
    { key: "redeem", label: "Redeem Token", href: "/redeem", icon: "ticket" },
    { key: "semua", label: "Semua Produk", href: "/products", icon: "grid" },
  ];

  const items = [...dbItems, ...utilityShortcuts];

  function scrollByAmount(delta: number) {
    railRef.current?.scrollBy({ left: delta, behavior: "smooth" });
  }

  return (
    <section id="kategori" className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF1FD] text-[#1B2CC1]">
            <LayoutGrid size={16} />
          </div>
          <h2 className="text-[16px] font-bold tracking-tight text-[#1B1C1C]">Kategori Produk Digital</h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => scrollByAmount(-260)}
            aria-label="Geser kategori ke kiri"
            className="pressable flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#64748B] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
          >
            <ChevronLeft size={15} />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(260)}
            aria-label="Geser kategori ke kanan"
            className="pressable flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#64748B] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <div ref={railRef} className="no-scrollbar mt-4 flex items-stretch gap-2 overflow-x-auto pb-1">
        {items.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className="pressable group flex min-w-[104px] flex-1 flex-col items-center justify-center gap-2.5 rounded-xl px-3 py-3 text-center transition-colors hover:bg-[#F4F6FA]"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF1FD]/75 text-[#1B2CC1] transition-colors duration-150 group-hover:bg-[#1B2CC1] group-hover:text-white">
              {renderIcon(item.icon)}
            </div>
            <span className="line-clamp-1 text-[12px] font-semibold text-[#434653] transition-colors group-hover:text-[#1B2CC1]">
              {item.label}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
