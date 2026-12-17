"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { Check, ChevronRight, Mail, Phone, ShieldCheck, Tag } from "lucide-react";
import { useCart } from "@/components/cart/cart-provider";
import { CheckoutStatusModal, type CheckoutModalState } from "@/components/checkout/checkout-status-modal";
import { createOrderAction } from "@/lib/actions/store";
import { formatRupiah } from "@/lib/format";
import { resolveProductImage } from "@/lib/image";
import type { PromoCode } from "@/types/store";

type PaymentCardDef = {
  value: string;
  label: string;
  sub: string;
  logos: { src: string; alt: string; heightClass: string }[];
};

const paymentCards: PaymentCardDef[] = [
  {
    value: "qris",
    label: "QRIS All Payment",
    sub: "Scan QRIS · Semua E-Wallet & Bank",
    logos: [{ src: "/images/payments/qris.svg", alt: "QRIS", heightClass: "h-6" }],
  },
  {
    value: "gopay",
    label: "GoPay (TF Nomor)",
    sub: "Transfer nomor GoPay + kirim bukti TF",
    logos: [{ src: "/images/payments/gopay.svg", alt: "GoPay", heightClass: "h-5" }],
  },
  {
    value: "shopeepay",
    label: "ShopeePay (TF Nomor)",
    sub: "Transfer nomor ShopeePay + kirim bukti TF",
    logos: [{ src: "/images/payments/shopeepay.svg", alt: "ShopeePay", heightClass: "h-6" }],
  },
  {
    value: "dana",
    label: "DANA (TF Nomor)",
    sub: "Transfer nomor DANA + kirim bukti TF",
    logos: [{ src: "/images/payments/dana.svg", alt: "DANA", heightClass: "h-5" }],
  },
  {
    value: "ovo",
    label: "OVO (TF Nomor)",
    sub: "Transfer nomor OVO + kirim bukti TF",
    logos: [{ src: "/images/payments/ovo.svg", alt: "OVO", heightClass: "h-[18px]" }],
  },
  {
    value: "transfer_bank",
    label: "Transfer Bank",
    sub: "BCA / Mandiri / SeaBank + bukti TF",
    logos: [
      { src: "/images/payments/bca.svg", alt: "BCA", heightClass: "h-4" },
      { src: "/images/payments/mandiri.svg", alt: "Mandiri", heightClass: "h-4" },
      { src: "/images/payments/seabank.svg", alt: "SeaBank", heightClass: "h-4" },
    ],
  },
];

const shippingOptions = [
  ["regular", "Reguler (2–5 hari kerja)"],
  ["express", "Express (1–2 hari kerja)"],
];

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const formRef = useRef<HTMLFormElement>(null);
  const [paymentMethod, setPaymentMethod] = useState("qris");
  const [shippingMethod, setShippingMethod] = useState("digital");
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [promoFeedback, setPromoFeedback] = useState("");
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [modalState, setModalState] = useState<CheckoutModalState>({ phase: "idle" });

  const hasPhysical = items.some((item) => item.product_type === "physical");
  const effectiveShipping = hasPhysical
    ? shippingMethod === "digital"
      ? "regular"
      : shippingMethod
    : "digital";
  const shippingCost =
    effectiveShipping === "express" ? 25000 : effectiveShipping === "regular" && hasPhysical ? 15000 : 0;
  const adminFee = paymentMethod === "qris" ? 1000 : 0;

  const discount = appliedPromo
    ? appliedPromo.discount_type === "percent"
      ? Math.floor((subtotal * Math.min(appliedPromo.discount_value, 100)) / 100)
      : Math.min(appliedPromo.discount_value, subtotal)
    : 0;
  const total = Math.max(0, subtotal - discount + shippingCost + adminFee);

  async function handleValidatePromo() {
    const trimmed = promoCode.trim().toUpperCase();
    if (!trimmed) {
      setAppliedPromo(null);
      setPromoFeedback("");
      return;
    }
    setCheckingPromo(true);
    setPromoFeedback("");
    try {
      const res = await fetch("/api/promo/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      });
      const data = (await res.json()) as { ok: boolean; promo?: PromoCode; error?: string };
      if (res.ok && data.ok && data.promo) {
        setAppliedPromo(data.promo);
        setPromoFeedback(`Kode ${data.promo.code} aktif!`);
      } else {
        setAppliedPromo(null);
        setPromoFeedback(data.error || "Kode promo tidak valid atau tidak aktif.");
      }
    } catch {
      setAppliedPromo(null);
      setPromoFeedback("Gagal memverifikasi kode promo.");
    } finally {
      setCheckingPromo(false);
    }
  }

  async function processOrder() {
    if (!formRef.current) return;
    if (!items.length) {
      setModalState({
        phase: "failed",
        orderNumber: "—",
        paymentMethod,
        total,
        reason: "Keranjang belanja masih kosong.",
      });
      return;
    }

    const formData = new FormData(formRef.current);
    const form = Object.fromEntries(formData.entries());

    setModalState({ phase: "processing", paymentMethod, total });
    const startedAt = Date.now();

    try {
      const result = await createOrderAction({ form, items, returnResult: true });
      const elapsed = Date.now() - startedAt;
      const waitMs = Math.max(0, 800 - elapsed);

      window.setTimeout(() => {
        if (result && "ok" in result && result.ok && result.order) {
          clearCart();
          setModalState({
            phase: "success",
            orderId: result.order.id,
            orderNumber: result.order.order_number,
            paymentMethod: result.order.payment_method,
            total: result.order.total,
            createdAt: result.order.created_at,
          });
        } else {
          setModalState({
            phase: "failed",
            orderNumber: "—",
            paymentMethod,
            total,
            reason: (result && "error" in result && result.error) || "Gagal memproses pesanan.",
          });
        }
      }, waitMs);
    } catch (err) {
      const elapsed = Date.now() - startedAt;
      window.setTimeout(() => {
        setModalState({
          phase: "failed",
          orderNumber: "—",
          paymentMethod,
          total,
          reason: err instanceof Error ? err.message : "Terjadi gangguan koneksi server.",
        });
      }, Math.max(0, 600 - elapsed));
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void processOrder();
  }

  return (
    <section className="section-shell py-6">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-[#64748B]">
        <Link href="/" className="hover:text-[#1B2CC1]">
          Beranda
        </Link>
        <ChevronRight size={13} />
        <Link href="/cart" className="hover:text-[#1B2CC1]">
          Keranjang
        </Link>
        <ChevronRight size={13} />
        <span className="font-semibold text-[#1B1C1C]">Checkout</span>
      </nav>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1B1C1C]">Checkout Pesanan</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Cukup isi nomor HP/WhatsApp &amp; email aktif, pilih pembayaran, lalu admin mengirim produk digital Anda.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#15803D]">
          <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
          Checkout Aman · Crestt Digital
        </span>
      </div>

      <form ref={formRef} onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <div className="tdm-fade-up space-y-5">
          {/* Simplified Customer Contact Card (Phone & Email only) */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:p-6">
            <h2 className="text-base font-extrabold text-[#1B1C1C]">Detail Pembeli &amp; Pengiriman</h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Pastikan nomor WhatsApp aktif untuk menerima konfirmasi &amp; token produk digital.
            </p>

            <input type="hidden" name="shipping_method" value={effectiveShipping} />

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
                <span className="inline-flex items-center gap-1.5">
                  <Phone size={13} className="text-[#1B2CC1]" />
                  <span>Nomor WhatsApp / HP *</span>
                </span>
                <input
                  name="customer_phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="08xxxxxxxxxx"
                  className="input text-base sm:text-sm"
                  required
                />
              </label>

              <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
                <span className="inline-flex items-center gap-1.5">
                  <Mail size={13} className="text-[#1B2CC1]" />
                  <span>Email Aktif *</span>
                </span>
                <input
                  name="customer_email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@email.com"
                  className="input text-base sm:text-sm"
                  required
                />
              </label>
            </div>

            {hasPhysical && (
              <div className="mt-5 grid gap-3.5 border-t border-[#F1F5F9] pt-4 sm:grid-cols-2">
                <p className="text-xs font-bold text-[#1B2CC1] sm:col-span-2">
                  Alamat Pengiriman (Khusus Produk Fisik)
                </p>
                <label className="grid gap-1.5 text-xs font-semibold text-[#434653] sm:col-span-2">
                  <span>Alamat lengkap</span>
                  <input
                    name="address"
                    placeholder="Nama jalan, nomor rumah, kota, kode pos"
                    className="input text-base sm:text-sm"
                    required
                  />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
                  <span>Kota / Kabupaten</span>
                  <input name="city" placeholder="Contoh: Jakarta Selatan" className="input text-base sm:text-sm" required />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
                  <span>Kurir Pengiriman</span>
                  <select
                    value={effectiveShipping}
                    onChange={(e) => setShippingMethod(e.target.value)}
                    className="input text-base sm:text-sm"
                  >
                    {shippingOptions.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>

          {/* Payment Method Cards with REAL Official Logos */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] sm:p-6">
            <h2 className="text-base font-extrabold text-[#1B1C1C]">Pilih Metode Pembayaran</h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Pilih metode QRIS, e-wallet, atau transfer bank lalu unggah bukti transfer di halaman berikutnya.
            </p>
            <input type="hidden" name="payment_method" value={paymentMethod} />

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
              {paymentCards.map((card) => {
                const selected = paymentMethod === card.value;
                return (
                  <button
                    key={card.value}
                    type="button"
                    onClick={() => setPaymentMethod(card.value)}
                    className={`pressable relative flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${
                      selected
                        ? "border-[#1B2CC1] bg-[#EEF1FD]/65 ring-1 ring-[#1B2CC1]/25 shadow-[0_6px_18px_rgba(27,44,193,0.1)]"
                        : "border-[#E5E7EB] bg-[#F8F9FC] hover:border-[#1B2CC1]/40 hover:bg-white"
                    }`}
                  >
                    {selected && (
                      <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#1B2CC1] text-white">
                        <Check size={12} strokeWidth={3} />
                      </span>
                    )}

                    <div className="flex min-h-[32px] flex-wrap items-center gap-2 pr-6">
                      {card.logos.map((logo) => (
                        <Image
                          key={logo.src}
                          src={logo.src}
                          alt={logo.alt}
                          width={96}
                          height={28}
                          unoptimized
                          className={`${logo.heightClass} w-auto object-contain`}
                        />
                      ))}
                    </div>

                    <div className="mt-2.5">
                      <p className={`text-xs font-extrabold ${selected ? "text-[#1B2CC1]" : "text-[#1B1C1C]"}`}>
                        {card.label}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-4 text-[#64748B]">{card.sub}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 grid gap-4 border-t border-[#F1F5F9] pt-5">
              <div className="grid gap-1.5">
                <label htmlFor="promo-code-input" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#434653]">
                  <Tag size={13} className="text-[#1B2CC1]" />
                  <span>Kode Promo (opsional)</span>
                </label>
                <div className="flex gap-2">
                  <input
                    id="promo-code-input"
                    name="promo_code"
                    value={promoCode}
                    onChange={(event) => {
                      setPromoCode(event.target.value.toUpperCase());
                      if (appliedPromo) setAppliedPromo(null);
                    }}
                    placeholder="Masukkan kode promo aktif"
                    className="input font-mono text-base uppercase sm:text-sm"
                  />
                  <button
                    type="button"
                    disabled={checkingPromo || !promoCode.trim()}
                    onClick={() => void handleValidatePromo()}
                    className="pressable shrink-0 rounded-xl border border-[#D2DBFA] bg-[#EEF1FD] px-4 text-xs font-bold text-[#1B2CC1] hover:bg-[#D2DBFA] disabled:opacity-50"
                  >
                    {checkingPromo ? "Cek..." : "Pakai"}
                  </button>
                </div>
                {promoFeedback && (
                  <p className={`text-xs font-semibold ${appliedPromo ? "text-[#15803D]" : "text-[#DC2626]"}`}>
                    {promoFeedback}
                  </p>
                )}
              </div>

              {appliedPromo?.requires_share_proof && (
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
                    <span>Upload bukti share (wajib untuk {appliedPromo.code})</span>
                    <input name="share_proof_file" type="file" accept="image/*" required className="input py-2" />
                  </label>
                  <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
                    <span>Link/catatan bukti share</span>
                    <input
                      name="share_proof_text"
                      placeholder="Contoh: link story/post atau username"
                      className="input"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Order Summary */}
        <aside className="tdm-slide-in h-fit rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] lg:sticky lg:top-24">
          <h2 className="text-base font-extrabold text-[#1B1C1C]">Ringkasan Pesanan</h2>

          <div className="mt-4 space-y-2.5">
            {items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D7DCE6] bg-[#F8F9FC] p-4 text-center">
                <p className="text-xs font-medium text-[#64748B]">Keranjang masih kosong.</p>
                <div className="mt-3 flex justify-center">
                  <Link
                    href="/products"
                    className="pressable rounded-lg bg-[#1B2CC1] px-4 py-2 text-xs font-bold text-white hover:bg-[#16239E]"
                  >
                    Pilih Produk di Katalog
                  </Link>
                </div>
              </div>
            ) : (
              items.map((item) => {
                const thumb = resolveProductImage({
                  slug: item.slug,
                  image_url: item.image_url ?? null,
                  product_type: item.product_type,
                  categories: null,
                });
                return (
                  <div key={item.id} className="flex items-center gap-3 rounded-xl bg-[#F7F8FB] p-2.5">
                    <Image
                      src={thumb}
                      alt={item.name}
                      width={44}
                      height={44}
                      unoptimized
                      className="h-11 w-11 shrink-0 rounded-lg object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#1B1C1C]">{item.name}</p>
                      <p className="text-[11px] text-[#64748B]">
                        {item.product_type === "digital" ? "Produk Digital" : "Produk Fisik"} · ×{item.quantity}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-extrabold text-[#1B2CC1] tabular-nums">
                      {formatRupiah(item.price * item.quantity)}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          <div className="mt-4 space-y-2.5 border-t border-[#F1F5F9] pt-4 text-sm text-[#64748B]">
            <p className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-semibold text-[#1B1C1C] tabular-nums">{formatRupiah(subtotal)}</span>
            </p>
            {appliedPromo && discount > 0 && (
              <p className="flex justify-between font-semibold text-[#16A34A]">
                <span>Promo {appliedPromo.code}</span>
                <span className="tabular-nums">-{formatRupiah(discount)}</span>
              </p>
            )}
            <p className="flex justify-between">
              <span>Ongkos kirim</span>
              <span className="font-semibold text-[#16A34A] tabular-nums">
                {shippingCost === 0 ? "Gratis (Digital)" : formatRupiah(shippingCost)}
              </span>
            </p>
            <p className="flex justify-between">
              <span>Biaya layanan</span>
              <span className="font-semibold text-[#1B1C1C] tabular-nums">{formatRupiah(adminFee)}</span>
            </p>
            <div className="flex justify-between border-t border-[#F1F5F9] pt-3 text-base font-extrabold text-[#1B1C1C]">
              <span>Total Bayar</span>
              <span className="text-xl text-[#1B2CC1] tabular-nums">{formatRupiah(total)}</span>
            </div>
          </div>

          <div className="mt-5">
            <button
              type="submit"
              disabled={!items.length || modalState.phase === "processing"}
              className="pressable flex h-12 w-full items-center justify-center rounded-xl bg-[#1B2CC1] px-5 text-sm font-bold text-white hover:bg-[#16239E] disabled:cursor-not-allowed disabled:bg-[#CBD5E1]"
            >
              {modalState.phase === "processing" ? "Memproses..." : "Bayar Sekarang"}
            </button>
          </div>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-[#64748B]">
            <ShieldCheck size={14} className="text-[#16A34A]" />
            <span>Data aman &amp; dilindungi garansi penuh Crestt Digital</span>
          </p>
        </aside>
      </form>

      <CheckoutStatusModal
        state={modalState}
        onClose={() => setModalState({ phase: "idle" })}
        onRetry={() => void processOrder()}
      />
    </section>
  );
}
