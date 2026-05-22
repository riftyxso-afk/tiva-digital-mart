"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ShoppingCart, Zap } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import type { Product } from "@/types/store";

export function AddToCartButton({ product, quantity = 1, buyNow = false }: { product: Product; quantity?: number; buyNow?: boolean }) {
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
    }, buyNow ? 250 : 900);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`pressable relative z-10 inline-flex min-h-11 w-full items-center justify-center rounded-lg px-4 py-2 font-bold text-white transition hover:shadow-[rgba(34,34,34,0.14)_0_4px_12px_0] ${status === "added" ? "tdm-pop bg-[#215EA9]" : buyNow ? "bg-[#F46200] hover:bg-[#d95700]" : "bg-[#307FE2] text-xs hover:bg-[#2C77D2]"}`}
    >
      {status === "added" ? <Check className="tdm-check-pop mr-2 inline" size={16} /> : buyNow ? <Zap className="mr-2 inline" size={16} /> : <ShoppingCart className="mr-2 inline" size={16} />}
      {status === "added" ? "Masuk" : buyNow ? "Beli Sekarang" : "Tambah Keranjang"}
    </button>
  );
}
