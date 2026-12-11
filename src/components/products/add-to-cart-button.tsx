"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Plus, ShoppingCart, Zap } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import type { Product } from "@/types/store";

export function AddToCartButton({
  product,
  quantity = 1,
  buyNow = false,
  variant = "primary",
  className = "",
}: {
  product: Product;
  quantity?: number;
  buyNow?: boolean;
  variant?: "primary" | "outline" | "icon";
  className?: string;
}) {
  const { addProduct } = useCart();
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "added">("idle");

  function handleClick(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    addProduct(product, quantity);
    setStatus("added");
    window.setTimeout(() => {
      setStatus("idle");
      if (buyNow) router.push("/checkout");
    }, buyNow ? 220 : 900);
  }

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={`Tambah ${product.name} ke keranjang`}
        title="Tambah ke keranjang"
        className={`pressable relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
          status === "added"
            ? "border-[#16A34A] bg-[#16A34A] text-white"
            : "border-[#E5E7EB] bg-[#F8F9FC] text-[#1B2CC1] hover:border-[#1B2CC1] hover:bg-[#1B2CC1] hover:text-white"
        } ${className}`}
      >
        {status === "added" ? <Check size={13} className="tdm-check-pop" /> : <Plus size={14} />}
      </button>
    );
  }

  if (variant === "outline") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`pressable inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-[1.5px] px-5 py-2.5 text-sm font-bold transition-colors ${
          status === "added"
            ? "border-[#16A34A] bg-[#ECFDF5] text-[#15803D]"
            : "border-[#1B2CC1] bg-white text-[#1B2CC1] hover:bg-[#EEF1FD]"
        } ${className}`}
      >
        {status === "added" ? <Check className="tdm-check-pop" size={16} /> : <Plus size={16} />}
        <span>{status === "added" ? "Ditambahkan" : "Keranjang"}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`pressable inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white transition-colors ${
        status === "added"
          ? "bg-[#16A34A]"
          : buyNow
            ? "bg-[#1B2CC1] hover:bg-[#16239E]"
            : "bg-[#1B2CC1] hover:bg-[#16239E]"
      } ${className}`}
    >
      {status === "added" ? (
        <Check className="tdm-check-pop" size={16} />
      ) : buyNow ? (
        <Zap size={16} />
      ) : (
        <ShoppingCart size={16} />
      )}
      <span>{status === "added" ? "Masuk Keranjang" : buyNow ? "Beli Sekarang" : "Tambah Keranjang"}</span>
    </button>
  );
}
