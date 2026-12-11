"use client";

import { useState } from "react";
import {
  Check,
  Heart,
  Lock,
  MessageSquareText,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Star,
  Zap,
} from "lucide-react";
import { AddToCartButton } from "@/components/products/add-to-cart-button";
import { formatRupiah } from "@/lib/format";
import { whatsappUrl } from "@/lib/whatsapp";
import type { Product } from "@/types/store";

export function ProductShareBar({ productName }: { productName: string }) {
  const [liked, setLiked] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {}
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F1F5F9] pt-3.5 text-xs text-[#64748B]">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => setLiked((prev) => !prev)}
          className={`pressable inline-flex items-center gap-1.5 font-medium transition-colors ${
            liked ? "text-[#DC2626]" : "hover:text-[#1B1C1C]"
          }`}
        >
          <Heart size={15} className={liked ? "fill-current" : ""} />
          <span>{liked ? "Difavoritkan" : "Favoritkan"}</span>
        </button>

        <span className="h-3.5 w-px bg-[#E5E7EB]" />

        <button
          type="button"
          onClick={handleShare}
          aria-label={`Bagikan ${productName}`}
          className="pressable inline-flex items-center gap-1.5 font-medium hover:text-[#1B2CC1]"
        >
          {copied ? <Check size={15} className="text-[#16A34A]" /> : <Share2 size={15} />}
          <span>{copied ? "Link Tersalin" : "Bagikan"}</span>
        </button>
      </div>

      <span className="inline-flex items-center gap-1 font-medium text-[#16A34A]">
        <Check size={14} />
        <span>Terverifikasi Resmi</span>
      </span>
    </div>
  );
}

export function ProductPurchasePanel({
  product,
  adminWhatsApp,
}: {
  product: Product;
  adminWhatsApp?: string;
}) {
  const [quantity, setQuantity] = useState(1);
  const maxStock = Math.max(1, product.stock || 1);
  const hasDiscount = Boolean(product.compare_at_price && product.compare_at_price > product.price);
  const discount = hasDiscount
    ? Math.max(1, Math.round((1 - product.price / (product.compare_at_price as number)) * 100))
    : null;
  const waHref = whatsappUrl(`Halo admin, saya ingin bertanya tentang produk ${product.name}.`, adminWhatsApp);

  return (
    <div className="flex flex-col">
      {/* Official / Category Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-md bg-[#EEF1FD] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#1B2CC1]">
          Official Digital Store
        </span>
        {product.categories?.name && (
          <span className="rounded-md bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-bold text-[#B45309]">
            {product.badge ? `${product.badge} · ` : ""}
            {product.categories.name}
          </span>
        )}
      </div>

      {/* Title */}
      <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#1B1C1C] sm:text-[26px]">
        {product.name}
      </h1>

      {/* Rating & Warranty Strip */}
      <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
        <span className="inline-flex items-center gap-1 font-bold text-[#1B1C1C]">
          5.0
          <span className="inline-flex items-center gap-0.5 text-[#F59E0B]">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star key={i} size={13} className="fill-current" />
            ))}
          </span>
        </span>
        <span className="h-3.5 w-px bg-[#E5E7EB]" />
        <span className="font-semibold text-[#1B1C1C]">
          {product.product_type === "digital" ? "Pengiriman Digital" : "Pengiriman Fisik"}
        </span>
        <span className="h-3.5 w-px bg-[#E5E7EB]" />
        {product.has_warranty ? (
          <span className="inline-flex items-center gap-1 font-semibold text-[#16A34A]">
            <ShieldCheck size={14} />
            {product.warranty_text || "Bergaransi"}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-semibold text-[#B45309]">
            <ShieldOff size={14} />
            Non-Garansi (No Warranty)
          </span>
        )}
      </div>

      {/* Price Box */}
      <div className="mt-4 rounded-xl border border-[#EEF0F4] bg-[#F8F9FC] p-4">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <p className="text-3xl font-extrabold tracking-tight text-[#1B2CC1] tabular-nums">
            {formatRupiah(product.price)}
          </p>
          {hasDiscount && (
            <>
              <p className="text-sm text-[#94A3B8] line-through tabular-nums">
                {formatRupiah(product.compare_at_price as number)}
              </p>
              <span className="rounded-md bg-[#DC2626] px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                Hemat {discount}%
              </span>
            </>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EAECEF] bg-white px-3.5 py-2.5 text-xs">
          <span className="inline-flex items-center gap-2 font-semibold text-[#434653]">
            <Sparkles size={14} className="shrink-0 text-[#1B2CC1]" />
            <span>Diskon 50% dengan kode promo SHARECRESTT50 saat checkout</span>
          </span>
          <span className="rounded-md bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-bold text-[#15803D]">
            Promo Aktif
          </span>
        </div>
      </div>

      {/* Variant / Package Pill */}
      <div className="mt-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#434653]">Paket / Tipe Produk:</span>
          <span className={product.has_warranty ? "font-semibold text-[#15803D]" : "font-semibold text-[#B45309]"}>
            {product.has_warranty
              ? `Termasuk ${product.warranty_text || "garansi resmi"}`
              : "Edisi Non-Garansi (No Warranty)"}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <div className="rounded-xl border-[1.5px] border-[#1B2CC1] bg-[#EEF1FD]/40 px-4 py-2 text-left">
            <p className="text-xs font-bold text-[#1B2CC1]">
              {product.product_type === "digital" ? "Akses Digital Penuh" : "Unit Original Standar"}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-[#64748B] tabular-nums">
              {formatRupiah(product.price)}
            </p>
          </div>
        </div>
      </div>

      {/* 3-Column Guarantee Feature Strip */}
      <div className="mt-4 grid gap-3 rounded-xl border border-[#EEF0F4] bg-[#F8F9FC] p-3.5 sm:grid-cols-3">
        <div className="flex items-start gap-2.5">
          <Zap size={16} className="mt-0.5 shrink-0 text-[#1B2CC1]" />
          <div>
            <p className="text-xs font-bold text-[#1B1C1C]">
              {product.product_type === "digital" ? "Redeem Cepat" : "Kirim 2–5 Hari"}
            </p>
            <p className="mt-0.5 text-[11px] leading-4 text-[#64748B]">
              {product.product_type === "digital"
                ? "Token aktif otomatis setelah konfirmasi."
                : `Berat ±${product.weight ?? 300}g, packing aman.`}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          {product.has_warranty ? (
            <>
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#16A34A]" />
              <div>
                <p className="text-xs font-bold text-[#1B1C1C]">{product.warranty_text || "Bergaransi"}</p>
                <p className="mt-0.5 text-[11px] leading-4 text-[#64748B]">
                  Dilindungi garansi penggantian sesuai ketentuan produk.
                </p>
              </div>
            </>
          ) : (
            <>
              <ShieldOff size={16} className="mt-0.5 shrink-0 text-[#D97706]" />
              <div>
                <p className="text-xs font-bold text-[#1B1C1C]">Non-Garansi</p>
                <p className="mt-0.5 text-[11px] leading-4 text-[#64748B]">
                  Edisi No Warranty. Cek login segera setelah produk diterima.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex items-start gap-2.5">
          <Lock size={16} className="mt-0.5 shrink-0 text-[#1B2CC1]" />
          <div>
            <p className="text-xs font-bold text-[#1B1C1C]">Transaksi Terjaga</p>
            <p className="mt-0.5 text-[11px] leading-4 text-[#64748B]">
              QRIS, Transfer Bank &amp; E-Wallet lengkap.
            </p>
          </div>
        </div>
      </div>

      {/* Quantity Row */}
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <span className="text-xs font-semibold text-[#434653]">Kuantitas:</span>
        <div className="inline-flex items-center overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
          <button
            type="button"
            aria-label="Kurangi jumlah"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="pressable flex h-9 w-9 items-center justify-center text-[#434653] hover:bg-[#F4F6FA] hover:text-[#1B2CC1]"
          >
            <Minus size={14} />
          </button>
          <span className="flex h-9 min-w-10 items-center justify-center border-x border-[#EAECEF] px-2 text-sm font-bold text-[#1B1C1C] tabular-nums">
            {quantity}
          </span>
          <button
            type="button"
            aria-label="Tambah jumlah"
            onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
            className="pressable flex h-9 w-9 items-center justify-center text-[#434653] hover:bg-[#F4F6FA] hover:text-[#1B2CC1]"
          >
            <Plus size={14} />
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#64748B]">
          <span>
            Tersisa <b className="text-[#1B1C1C] tabular-nums">{product.stock} unit</b>
          </span>
          <span className="rounded bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-bold text-[#15803D]">
            {product.product_type === "digital" ? "Ready Digital" : "Ready Stock"}
          </span>
        </div>
      </div>

      {/* CTA Action Row (Exact Moonpedia Layout) */}
      <div className="mt-5 flex items-center gap-2.5">
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat penjual"
          title="Chat penjual via WhatsApp"
          className="pressable flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#434653] hover:border-[#1B2CC1]/40 hover:bg-[#EEF1FD] hover:text-[#1B2CC1]"
        >
          <MessageSquareText size={18} />
        </a>
        <div className="flex-1">
          <AddToCartButton product={product} quantity={quantity} variant="outline" />
        </div>
        <div className="flex-1">
          <AddToCartButton product={product} quantity={quantity} buyNow variant="primary" />
        </div>
      </div>
    </div>
  );
}
