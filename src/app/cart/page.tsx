"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight, Minus, Plus, ShieldCheck, ShoppingCart, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { resolveProductImage } from "@/lib/image";
import { formatRupiah } from "@/lib/format";

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const hasPhysical = items.some((item) => item.product_type === "physical");
  const shipping = hasPhysical ? 15000 : 0;
  const total = subtotal + shipping;

  if (!items.length) {
    return (
      <section className="section-shell max-w-2xl py-16">
        <div className="tdm-fade-up flex flex-col items-center rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF1FD] text-[#1B2CC1]">
            <ShoppingCart size={26} />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#1B1C1C]">
            Keranjang belanja masih kosong
          </h1>
          <p className="mt-2 max-w-md text-sm text-[#64748B]">
            Jelajahi katalog produk digital, prompt AI, template kreator, dan perlengkapan setup favoritmu.
          </p>
          <Link
            href="/products"
            className="pressable mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-[#1B2CC1] px-6 text-sm font-bold text-white hover:bg-[#16239E]"
          >
            <span>Jelajahi Katalog</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="section-shell py-6">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-[#64748B]">
        <Link href="/" className="hover:text-[#1B2CC1]">
          Beranda
        </Link>
        <ChevronRight size={13} />
        <span className="font-semibold text-[#1B1C1C]">Keranjang Belanja</span>
      </nav>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B1C1C]">Keranjang Belanja</h1>
          <p className="mt-0.5 text-xs text-[#64748B]">{items.length} item siap untuk diproses ke checkout</p>
        </div>
        <Link href="/products" className="text-xs font-bold text-[#1B2CC1] hover:text-[#16239E]">
          + Tambah produk lain
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          {items.map((item, index) => {
            const imgSrc = resolveProductImage({
              slug: item.slug,
              image_url: item.image_url ?? null,
              product_type: item.product_type,
              categories: null,
            });

            return (
              <div
                key={item.id}
                className="tdm-fade-up flex flex-col gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:flex-row sm:items-center"
                style={{ animationDelay: `${index * 35}ms` }}
              >
                <Link
                  href={`/products/${item.slug}`}
                  className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#EAECEF] bg-[#F8F9FC]"
                >
                  <Image
                    src={imgSrc}
                    alt={item.name}
                    width={96}
                    height={96}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-[#EEF1FD] px-2 py-0.5 text-[10px] font-bold uppercase text-[#1B2CC1]">
                      {item.product_type === "digital" ? "Digital" : "Fisik"}
                    </span>
                  </div>
                  <Link
                    href={`/products/${item.slug}`}
                    className="mt-1 block truncate text-sm font-bold text-[#1B1C1C] hover:text-[#1B2CC1]"
                  >
                    {item.name}
                  </Link>
                  <p className="mt-1 text-base font-extrabold text-[#1B2CC1] tabular-nums">
                    {formatRupiah(item.price)}
                  </p>

                  <div className="mt-3 flex items-center gap-2">
                    <div className="inline-flex items-center overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                      <button
                        type="button"
                        aria-label="Kurangi quantity"
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="pressable flex h-9 w-9 items-center justify-center text-[#434653] hover:bg-[#F4F6FA]"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="flex h-9 min-w-9 items-center justify-center border-x border-[#EAECEF] text-sm font-bold text-[#1B1C1C] tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Tambah quantity"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="pressable flex h-9 w-9 items-center justify-center text-[#434653] hover:bg-[#F4F6FA]"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <span className="ml-2 text-xs text-[#64748B] tabular-nums">
                      Subtotal: <b className="text-[#1B1C1C]">{formatRupiah(item.price * item.quantity)}</b>
                    </span>

                    <button
                      type="button"
                      aria-label="Hapus produk"
                      onClick={() => removeItem(item.id)}
                      className="pressable ml-auto flex h-9 w-9 items-center justify-center rounded-lg border border-[#FEE2E2] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <aside className="tdm-slide-in h-fit rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] lg:sticky lg:top-24">
          <h2 className="text-base font-extrabold text-[#1B1C1C]">Ringkasan Belanja</h2>

          <div className="mt-4 space-y-2.5 text-sm text-[#64748B]">
            <p className="flex justify-between">
              <span>Subtotal produk</span>
              <span className="font-semibold text-[#1B1C1C] tabular-nums">{formatRupiah(subtotal)}</span>
            </p>
            <p className="flex justify-between">
              <span>Estimasi ongkir</span>
              <span className="font-semibold text-[#1B1C1C] tabular-nums">
                {shipping === 0 ? "Gratis" : formatRupiah(shipping)}
              </span>
            </p>
            <div className="flex justify-between border-t border-[#F1F5F9] pt-3 text-base font-extrabold text-[#1B1C1C]">
              <span>Total</span>
              <span className="text-[#1B2CC1] tabular-nums">{formatRupiah(total)}</span>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-[#D5DDFB] bg-[#EEF1FD]/60 px-3.5 py-2.5 text-xs text-[#1B2CC1]">
            Gunakan kode <b className="font-mono">SHARECRESTT50</b> di halaman checkout untuk diskon 50%!
          </div>

          <Link
            href="/checkout"
            className="pressable mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1B2CC1] px-5 text-sm font-bold text-white hover:bg-[#16239E]"
          >
            <span>Lanjut ke Checkout</span>
            <ArrowRight size={16} />
          </Link>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#64748B]">
            <ShieldCheck size={14} className="text-[#16A34A]" />
            <span>Transaksi aman dengan verifikasi langsung admin</span>
          </p>
        </aside>
      </div>
    </section>
  );
}
