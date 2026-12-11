"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock3,
  ExternalLink,
  Home,
  Package,
  RefreshCw,
  Search,
  Sparkles,
  Truck,
  Zap,
} from "lucide-react";
import { formatDate, formatRupiah } from "@/lib/format";
import { isValidImageUrl } from "@/lib/image";

type TrackedOrderItem = {
  id: string;
  product_name: string;
  price: number;
  quantity: number;
  product_type: "digital" | "physical";
  image_url: string | null;
  category_name: string | null;
};

type TrackedOrder = {
  id: string;
  order_number: string;
  customer_label: string;
  destination_summary: string;
  payment_method: string;
  shipping_method: string;
  subtotal: number;
  shipping_cost: number;
  admin_fee: number;
  total: number;
  payment_status: string;
  order_status: string;
  tracking_number: string | null;
  has_payment_proof: boolean;
  has_deliveries: boolean;
  delivery_count: number;
  has_active_token: boolean;
  has_digital: boolean;
  has_physical: boolean;
  paid_at: string | null;
  payment_proof_submitted_at: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
  items: TrackedOrderItem[];
};

type RoadmapStepState = "done" | "current" | "upcoming";

function formatShortDate(iso: string | null) {
  if (!iso) return null;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function estimateDeliveryText(order: TrackedOrder) {
  if (order.order_status === "completed") {
    return `Selesai · ${formatShortDate(order.updated_at) ?? "Sudah terkirim"}`;
  }
  const base = new Date(order.created_at);
  if (order.has_physical) {
    const est = new Date(base.getTime() + 3 * 24 * 60 * 60 * 1000);
    return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(est);
  }
  const est = new Date(base.getTime() + 15 * 60 * 1000);
  return `${new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(est)} WIB`;
}

function resolveStatusSummary(order: TrackedOrder) {
  const isRejected =
    order.order_status === "payment_rejected" ||
    order.order_status === "cancelled" ||
    order.payment_status === "rejected" ||
    order.payment_status === "failed";

  if (isRejected) {
    return {
      headline: "Pesanan Perlu Tindakan",
      subtitle: "Pembayaran ditolak atau pesanan dibatalkan. Hubungi admin atau unggah bukti ulang.",
      footnote: "Silakan unggah ulang bukti transfer yang valid atau hubungi CS AI / Admin Live.",
      footnoteTone: "text-[#DC2626]",
      badgeBg: "bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]",
      paymentLabel: "Ditolak / Gagal",
      paymentTone: "text-[#DC2626]",
      stepIndex: 1,
      isRejected: true,
    };
  }

  if (order.order_status === "completed") {
    return {
      headline: "Pesanan Selesai!",
      subtitle: order.has_deliveries
        ? "Akun, 2FA, dan file .txt sudah tersedia untuk diunduh."
        : "Pesanan telah selesai diproses dan dikirim.",
      footnote: "Pesanan sudah dikonfirmasi selesai. Klik detail order untuk akses produk.",
      footnoteTone: "text-[#16A34A]",
      badgeBg: "bg-[#ECFDF5] border-[#BBF7D0] text-[#15803D]",
      paymentLabel: "Lunas · Terverifikasi",
      paymentTone: "text-[#15803D]",
      stepIndex: 4,
      isRejected: false,
    };
  }

  if (
    order.order_status === "approved" ||
    order.order_status === "processing" ||
    order.order_status === "shipped" ||
    order.payment_status === "paid"
  ) {
    return {
      headline: order.order_status === "shipped" ? "Pesanan Dalam Pengiriman" : "Pesanan Sedang Disiapkan",
      subtitle: order.has_physical
        ? "Paket fisik sedang diproses menuju alamat pengiriman."
        : "Pembayaran terverifikasi. Akun / file .txt & token sedang disiapkan.",
      footnote: "Pesanan Anda telah dikonfirmasi dan sedang dalam proses pengiriman.",
      footnoteTone: "text-[#16A34A]",
      badgeBg: "bg-[#EEF1FD] border-[#D2DBFA] text-[#1B2CC1]",
      paymentLabel: "Terverifikasi",
      paymentTone: "text-[#15803D]",
      stepIndex: 2,
      isRejected: false,
    };
  }

  if (order.order_status === "waiting_verification" || order.has_payment_proof) {
    return {
      headline: "Menunggu Verifikasi Admin",
      subtitle: "Bukti pembayaran sudah masuk dan sedang dicek tim admin.",
      footnote: "Bukti transfer sudah diterima. Proses verifikasi biasanya 1–10 menit.",
      footnoteTone: "text-[#1B2CC1]",
      badgeBg: "bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]",
      paymentLabel: "Bukti Terunggah · Cek Admin",
      paymentTone: "text-[#D97706]",
      stepIndex: 1,
      isRejected: false,
    };
  }

  return {
    headline: "Menunggu Pembayaran",
    subtitle: "Selesaikan transfer QRIS / e-wallet lalu unggah bukti bayar.",
    footnote: "Segera selesaikan pembayaran agar pesanan langsung diproses otomatis.",
    footnoteTone: "text-[#D97706]",
    badgeBg: "bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]",
    paymentLabel: "Menunggu Bayar",
    paymentTone: "text-[#D97706]",
    stepIndex: 0,
    isRejected: false,
  };
}

function buildRoadmapSteps(order: TrackedOrder) {
  const meta = resolveStatusSummary(order);
  const idx = meta.stepIndex; // 0, 1, 2, or 4 (all done)

  const stateFor = (stepPos: number): RoadmapStepState => {
    if (idx >= 4) return "done";
    if (stepPos < idx) return "done";
    if (stepPos === idx) return "current";
    return "upcoming";
  };

  return [
    {
      key: "created",
      title: "Pesanan Dibuat",
      time: formatShortDate(order.created_at) ?? formatDate(order.created_at),
      desc: "Checkout berhasil & nomor invoice aktif",
      state: idx === 0 ? ("current" as const) : ("done" as const),
      icon: "check" as const,
    },
    {
      key: "payment",
      title: meta.isRejected ? "Verifikasi Pembayaran" : "Pembayaran Diterima",
      time:
        formatShortDate(order.paid_at ?? order.approved_at ?? order.payment_proof_submitted_at) ??
        (order.has_payment_proof ? "Bukti diunggah" : "Menunggu transfer"),
      desc: meta.isRejected
        ? "Bukti pembayaran perlu dicek ulang"
        : order.payment_status === "paid"
          ? `Pembayaran ${order.payment_method.toUpperCase()} terkonfirmasi`
          : order.has_payment_proof
            ? "Bukti transfer masuk antrean admin"
            : "Bayar via QRIS / GoPay / ShopeePay / Bank",
      state: stateFor(1),
      icon: "payment" as const,
    },
    {
      key: "fulfill",
      title: order.has_physical ? "Paket Dikirim" : "Menyiapkan Pengiriman",
      time:
        formatShortDate(order.approved_at ?? order.paid_at) ??
        (idx >= 2 ? formatShortDate(order.updated_at) ?? "Sedang diproses" : "Menunggu verifikasi"),
      desc: order.has_physical
        ? order.tracking_number
          ? `Resi aktif: ${order.tracking_number}`
          : "Pesanan dikemas & siap diserahkan kurir"
        : order.has_deliveries
          ? `${order.delivery_count} item akun / .txt siap dikirim`
          : "Akun, password, 2FA & file .txt sedang disiapkan",
      state: stateFor(2),
      icon: "process" as const,
    },
    {
      key: "delivered",
      title: "Selesai & Siap Klaim",
      time:
        order.order_status === "completed"
          ? formatShortDate(order.updated_at) ?? "Selesai"
          : `Estimasi ${estimateDeliveryText(order).split("·")[0]?.trim()}`,
      desc: order.has_physical
        ? "Pesanan diterima di alamat tujuan"
        : "Akun, 2FA & file .txt aktif di halaman Order",
      state: order.order_status === "completed" ? ("done" as const) : ("upcoming" as const),
      icon: "home" as const,
    },
  ];
}

export function TrackOrderClient() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("order") ?? searchParams.get("q") ?? "";

  const [queryInput, setQueryInput] = useState(initialQuery);
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"summary" | "roadmap">("summary");
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (trimmed.length < 3) {
      setError("Masukkan minimal 3 karakter Nomor Order (TDM-...) atau Nomor WhatsApp.");
      return;
    }
    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const res = await fetch(`/api/orders/track?q=${encodeURIComponent(trimmed)}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; orders?: TrackedOrder[] };
      if (!res.ok || !data.ok) {
        setOrders([]);
        setSelectedId(null);
        setError(data.error ?? "Gagal melacak pesanan.");
        return;
      }
      const list = data.orders ?? [];
      setOrders(list);
      setSelectedId(list[0]?.id ?? null);
      setViewMode("summary");
    } catch {
      setOrders([]);
      setSelectedId(null);
      setError("Koneksi terputus saat melacak pesanan. Coba beberapa saat lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const trimmed = initialQuery.trim();
    if (trimmed.length < 3) return;
    let cancelled = false;

    fetch(`/api/orders/track?q=${encodeURIComponent(trimmed)}`, { cache: "no-store" })
      .then(async (res) => ({
        ok: res.ok,
        data: (await res.json()) as { ok?: boolean; error?: string; orders?: TrackedOrder[] },
      }))
      .then(({ ok, data }) => {
        if (cancelled) return;
        setHasSearched(true);
        if (!ok || !data.ok) {
          setOrders([]);
          setSelectedId(null);
          setError(data.error ?? "Gagal melacak pesanan.");
          return;
        }
        const list = data.orders ?? [];
        setError(null);
        setOrders(list);
        setSelectedId(list[0]?.id ?? null);
        setViewMode("summary");
      })
      .catch(() => {
        if (cancelled) return;
        setHasSearched(true);
        setOrders([]);
        setSelectedId(null);
        setError("Koneksi terputus saat melacak pesanan. Coba beberapa saat lagi.");
      });

    return () => {
      cancelled = true;
    };
  }, [initialQuery]);

  const activeOrder = orders.find((o) => o.id === selectedId) ?? orders[0] ?? null;
  const statusInfo = activeOrder ? resolveStatusSummary(activeOrder) : null;
  const roadmapSteps = activeOrder ? buildRoadmapSteps(activeOrder) : [];
  const leadItem = activeOrder?.items[0] ?? null;
  const extraCount = activeOrder ? Math.max(0, activeOrder.items.length - 1) : 0;

  return (
    <div className="min-h-[calc(100vh-140px)] bg-[#F4F5F8] py-8 sm:py-12">
      <div className="section-shell">
        {/* Hero Search Header */}
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D5DDFB] bg-[#EEF1FD] px-3.5 py-1 text-xs font-bold text-[#1B2CC1]">
            <Package size={13} />
            <span>Live Order Tracker · Real-Time Database</span>
          </span>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl">
            Lacak Status Pesanan Anda
          </h1>
          <p className="mt-2 text-sm text-[#64748B]">
            Masukkan Nomor Order (<span className="font-mono font-semibold text-[#1B2CC1]">CRD-...</span>) atau Nomor
            WhatsApp yang dipakai saat checkout.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runSearch(queryInput);
            }}
            className="mx-auto mt-6 flex max-w-xl flex-col gap-2 rounded-[22px] border border-[#E2E8F0] bg-white p-2 shadow-[0_10px_28px_rgba(15,23,42,0.06)] transition-all focus-within:border-[#1B2CC1] focus-within:ring-4 focus-within:ring-[#1B2CC1]/10 sm:flex-row sm:items-center sm:rounded-full sm:p-1.5 sm:pl-4"
          >
            <div className="flex flex-1 items-center gap-2.5 px-2 sm:px-0">
              <Search size={18} className="shrink-0 text-[#94A3B8]" />
              <input
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder="Contoh: CRD-882410... atau 0812xxxxxxxx"
                className="h-11 w-full bg-transparent text-base font-semibold text-[#0F172A] outline-none placeholder:font-normal placeholder:text-[#94A3B8] sm:text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="pressable inline-flex h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-[#1B2CC1] px-5 text-sm font-bold text-white shadow-[0_6px_18px_rgba(27,44,193,0.24)] hover:bg-[#142094] disabled:opacity-60 sm:w-auto sm:rounded-full"
            >
              {loading ? <RefreshCw size={15} className="animate-spin" /> : null}
              <span>{loading ? "Mencari..." : "Cari Order"}</span>
            </button>
          </form>

          {error && (
            <div className="mx-auto mt-4 flex max-w-xl items-center justify-center gap-2 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#DC2626]">
              <AlertCircle size={15} />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Multiple orders selector (e.g. searched by phone number) */}
        {orders.length > 1 && (
          <div className="mx-auto mt-6 flex max-w-3xl flex-wrap items-center justify-center gap-2">
            {orders.map((ord) => {
              const selected = ord.id === activeOrder?.id;
              return (
                <button
                  key={ord.id}
                  type="button"
                  onClick={() => setSelectedId(ord.id)}
                  className={`pressable rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold transition-colors ${
                    selected
                      ? "border-[#1B2CC1] bg-[#1B2CC1] text-white"
                      : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#1B2CC1]/40"
                  }`}
                >
                  {ord.order_number} · {formatRupiah(ord.total)}
                </button>
              );
            })}
          </div>
        )}

        {/* Active Order View */}
        {activeOrder && statusInfo && (
          <div className="mt-8">
            {/* View Mode Toggle Pill */}
            <div className="mb-5 flex justify-center">
              <div className="inline-flex rounded-full border border-[#E2E8F0] bg-white p-1 shadow-xs">
                <button
                  type="button"
                  onClick={() => setViewMode("summary")}
                  className={`pressable rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                    viewMode === "summary"
                      ? "bg-[#111827] text-white"
                      : "text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  Ringkasan Order
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("roadmap")}
                  className={`pressable rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                    viewMode === "roadmap"
                      ? "bg-[#1B2CC1] text-white"
                      : "text-[#64748B] hover:text-[#0F172A]"
                  }`}
                >
                  Delivery Roadmap
                </button>
              </div>
            </div>

            {viewMode === "summary" ? (
              /* T1 — Order Status Summary Card (faithful to Ref Image 2) */
              <div className="tdm-fade-up mx-auto max-w-[490px] rounded-[32px] border border-[#E8EBF1] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.08)] sm:p-8">
                <div className="flex flex-col items-center text-center">
                  <div
                    className={`flex h-20 w-20 items-center justify-center rounded-full border-4 ${
                      statusInfo.isRejected
                        ? "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
                        : activeOrder.order_status === "completed"
                          ? "border-[#BBF7D0] bg-[#DCFCE7] text-[#15803D]"
                          : "border-[#D2DBFA] bg-[#EEF1FD] text-[#1B2CC1]"
                    }`}
                  >
                    {statusInfo.isRejected ? (
                      <AlertCircle size={34} />
                    ) : activeOrder.order_status === "completed" ? (
                      <CheckCircle2 size={34} />
                    ) : activeOrder.has_physical ? (
                      <Truck size={34} />
                    ) : (
                      <Zap size={34} />
                    )}
                  </div>

                  <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0F172A]">Order Status</h2>
                  <p className="mt-1 text-sm font-medium text-[#64748B]">{statusInfo.subtitle}</p>
                </div>

                {/* Product Summary Pill */}
                <div className="mt-6 flex items-center gap-3.5 rounded-[20px] border border-[#EEF1F6] bg-[#F7F8FB] p-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
                    {leadItem && isValidImageUrl(leadItem.image_url) ? (
                      <Image
                        src={leadItem.image_url as string}
                        alt={leadItem.product_name}
                        width={56}
                        height={56}
                        unoptimized
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package size={24} className="text-[#1B2CC1]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-[#64748B]">
                      {leadItem?.category_name || (activeOrder.has_physical ? "Produk Fisik" : "Produk Digital")}
                    </p>
                    <p className="truncate text-sm font-extrabold text-[#0F172A]">
                      {leadItem ? leadItem.product_name : `Pesanan ${activeOrder.order_number}`}
                    </p>
                    <p className="text-xs font-medium text-[#64748B]">
                      {leadItem ? `${leadItem.quantity}x` : "1 item"}
                      {extraCount > 0 ? ` + ${extraCount} item lainnya` : ""} · {activeOrder.customer_label}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-extrabold text-[#0F172A] tabular-nums">
                    {formatRupiah(activeOrder.total)}
                  </p>
                </div>

                {/* Order Summary Key-Value Table */}
                <div className="mt-6 border-t border-[#E8EBF1] pt-4">
                  <h3 className="text-base font-bold text-[#0F172A]">Order Summary</h3>
                </div>
                <div className="mt-3 space-y-3 border-t border-[#E8EBF1] pt-4 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#64748B]">Order ID</span>
                    <span className="font-mono font-bold text-[#0F172A]">{activeOrder.order_number}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#64748B]">Metode Pengiriman</span>
                    <span className="text-right font-bold text-[#0F172A]">
                      {activeOrder.shipping_method || (activeOrder.has_physical ? "Kurir Ekspedisi" : "Instant Digital")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#64748B]">Pembayaran</span>
                    <span className={`font-bold ${statusInfo.paymentTone}`}>
                      {activeOrder.payment_method.toUpperCase()} · {statusInfo.paymentLabel}
                    </span>
                  </div>
                  {activeOrder.tracking_number && (
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#64748B]">Tracking / Resi</span>
                      <span className="font-mono font-bold text-[#1B2CC1]">{activeOrder.tracking_number}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[#64748B]">Estimasi Selesai</span>
                    <span className="font-bold text-[#0F172A]">{estimateDeliveryText(activeOrder)}</span>
                  </div>
                </div>

                {/* Primary Track Order Pill CTA */}
                <div className="mt-7 space-y-3">
                  <button
                    type="button"
                    onClick={() => setViewMode("roadmap")}
                    className="pressable inline-flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#111827] px-6 text-sm font-bold text-white shadow-[0_10px_24px_rgba(15,23,42,0.2)] hover:bg-[#1E293B]"
                  >
                    <span>Track Order · Lihat Delivery Roadmap</span>
                    <ArrowRight size={16} />
                  </button>

                  <p className={`text-center text-xs font-semibold ${statusInfo.footnoteTone}`}>
                    {statusInfo.footnote}
                  </p>
                </div>
              </div>
            ) : (
              /* T2 — 4-Step Horizontal Delivery Roadmap Card (faithful to Ref Image 1) */
              <div className="tdm-fade-up mx-auto max-w-5xl rounded-[32px] border border-[#E8EBF1] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.08)] sm:p-10">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-extrabold tracking-tight text-[#1B2CC1]">crestt digital</p>
                    <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#0F172A] sm:text-3xl">
                      Delivery Roadmap
                    </h2>
                    <p className="mt-1 font-mono text-sm font-semibold text-[#64748B]">
                      Order ID: {activeOrder.order_number}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${statusInfo.badgeBg}`}
                    >
                      <span className="h-2 w-2 rounded-full bg-current" />
                      <span>{statusInfo.headline}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => void runSearch(activeOrder.order_number)}
                      disabled={loading}
                      className="pressable inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-bold text-[#334155] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
                    >
                      <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
                      <span>Refresh</span>
                    </button>
                  </div>
                </div>

                {/* 4-Step Horizontal Roadmap (vertical timeline with connectors on mobile, horizontal on md+) */}
                <div className="mt-8 grid gap-0 md:mt-10 md:grid-cols-4">
                  {roadmapSteps.map((step, i) => {
                    const isLast = i === roadmapSteps.length - 1;
                    const nextStep = !isLast ? roadmapSteps[i + 1] : null;
                    const connectorSolid = step.state === "done" && nextStep && nextStep.state !== "upcoming";

                    return (
                      <div
                        key={step.key}
                        className={`relative flex flex-row items-start gap-4 md:flex-col md:items-center md:gap-0 md:px-3 ${
                          isLast ? "pb-0" : "pb-7 md:pb-0"
                        }`}
                      >
                        {/* Mobile Vertical Connector Line */}
                        {!isLast && (
                          <div
                            aria-hidden="true"
                            className={`absolute bottom-0 left-[27px] top-14 w-0 md:hidden ${
                              connectorSolid
                                ? "border-l-[3px] border-[#16A34A]"
                                : "border-l-[3px] border-dotted border-[#CBD5E1]"
                            }`}
                          />
                        )}

                        {/* Desktop Horizontal Connector Line */}
                        {!isLast && (
                          <div
                            aria-hidden="true"
                            className={`absolute left-[calc(50%+32px)] right-[calc(-50%+32px)] top-7 hidden h-0 md:block ${
                              connectorSolid
                                ? "border-t-[3px] border-[#16A34A]"
                                : "border-t-[3px] border-dotted border-[#CBD5E1]"
                            }`}
                          />
                        )}

                        {/* Step Circle Node */}
                        <div
                          className={`relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-full transition-all ${
                            step.state === "done"
                              ? "bg-[#16A34A] text-white shadow-[0_8px_18px_rgba(22,163,74,0.25)]"
                              : step.state === "current"
                                ? statusInfo.isRejected
                                  ? "border-[3px] border-[#DC2626] bg-white text-[#DC2626]"
                                  : "border-[3px] border-[#1B2CC1] bg-white text-[#1B2CC1] shadow-[0_0_0_6px_rgba(27,44,193,0.1)]"
                                : "border-2 border-[#CBD5E1] bg-white text-[#94A3B8]"
                          }`}
                        >
                          {step.state === "done" ? (
                            <Check size={24} strokeWidth={3} />
                          ) : step.icon === "home" ? (
                            <Home size={22} />
                          ) : step.icon === "payment" ? (
                            <Clock3 size={22} />
                          ) : activeOrder.has_physical ? (
                            <Truck size={22} />
                          ) : (
                            <Zap size={22} />
                          )}
                        </div>

                        {/* Step Text */}
                        <div className="md:mt-5 md:text-center">
                          <p
                            className={`text-sm font-extrabold ${
                              step.state === "done"
                                ? "text-[#15803D]"
                                : step.state === "current"
                                  ? statusInfo.isRejected
                                    ? "text-[#DC2626]"
                                    : "text-[#1B2CC1]"
                                  : "text-[#64748B]"
                            }`}
                          >
                            {step.title}
                          </p>
                          <p className="mt-1 text-xs font-bold text-[#0F172A]">{step.time}</p>
                          <p className="mt-1.5 max-w-[200px] text-xs leading-5 text-[#64748B]">{step.desc}</p>

                          {step.state === "current" && (
                            <span
                              className={`mt-3 inline-flex rounded-full px-3.5 py-1 text-[11px] font-bold ${
                                statusInfo.isRejected
                                  ? "bg-[#FEF2F2] text-[#DC2626]"
                                  : "bg-[#EEF1FD] text-[#1B2CC1]"
                              }`}
                            >
                              Current Status
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom Tinted 2-Column Info Strip (Ref Image 1) */}
                <div className="mt-10 grid gap-4 rounded-[20px] border border-[#E6ECFF] bg-[#F5F7FF] p-5 sm:grid-cols-2 sm:divide-x sm:divide-[#DCE2F8] sm:gap-0">
                  <div className="flex items-center gap-3.5 sm:pr-6">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#1B2CC1] shadow-xs">
                      <Calendar size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#64748B]">Estimated Delivery</p>
                      <p className="mt-0.5 text-base font-extrabold text-[#1B2CC1]">
                        {estimateDeliveryText(activeOrder)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5 sm:pl-6">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#1B2CC1] shadow-xs">
                      {activeOrder.has_physical ? <Truck size={20} /> : <Zap size={20} />}
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#64748B]">
                        {activeOrder.has_physical ? "Courier Partner" : "Metode Pengiriman"}
                      </p>
                      <p className="mt-0.5 text-base font-extrabold text-[#0F172A]">
                        {activeOrder.shipping_method ||
                          (activeOrder.has_physical ? "Ekspedisi Reguler" : "Crestt Instant Digital Vault (.txt)")}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                  {activeOrder.payment_status !== "paid" && activeOrder.order_status !== "completed" ? (
                    <Link
                      href={`/payment-instruction/${activeOrder.id}`}
                      className="pressable inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1B2CC1] px-5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(27,44,193,0.24)] hover:bg-[#142094] sm:w-auto"
                    >
                      <span>{activeOrder.has_payment_proof ? "Lihat Instruksi / Upload Ulang Bukti" : "Bayar & Upload Bukti TF"}</span>
                      <ExternalLink size={14} />
                    </Link>
                  ) : null}

                  <Link
                    href={`/order/${activeOrder.id}`}
                    className="pressable inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#111827] px-5 text-xs font-bold text-white hover:bg-[#1E293B] sm:w-auto"
                  >
                    <span>
                      {activeOrder.has_deliveries || activeOrder.has_active_token
                        ? "Buka Halaman Order & Klaim Akun / .txt"
                        : "Lihat Detail Pesanan"}
                    </span>
                    <ArrowRight size={14} />
                  </Link>

                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new Event("tiva-open-chat"))}
                    className="pressable inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#EEF1FD] px-5 text-xs font-bold text-[#1B2CC1] hover:bg-[#DCE2F8] sm:w-auto"
                  >
                    <Sparkles size={14} />
                    <span>Kendala? Chat Crestt CS AI / Admin Live</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setViewMode("summary")}
                    className="pressable inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-4 text-xs font-bold text-[#475569] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1] sm:ml-auto sm:w-auto"
                  >
                    <ArrowLeft size={14} />
                    <span>Kembali ke Ringkasan</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Empty State (Searched, No Results) */}
        {hasSearched && !loading && !error && orders.length === 0 && (
          <div className="tdm-fade-up mx-auto mt-10 max-w-lg rounded-[28px] border border-[#E8EBF1] bg-white p-8 text-center shadow-xs">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F4F6FA] text-[#64748B]">
              <Search size={24} />
            </div>
            <h2 className="mt-4 text-lg font-extrabold text-[#0F172A]">Pesanan Tidak Ditemukan</h2>
            <p className="mt-1.5 text-sm leading-6 text-[#64748B]">
              Kami tidak menemukan order dengan kata kunci <span className="font-mono font-bold text-[#0F172A]">{queryInput}</span>.
              Pastikan nomor order (contoh <span className="font-mono">CRD-...</span>) atau nomor WhatsApp sudah sesuai.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => window.dispatchEvent(new Event("tiva-open-chat"))}
                className="pressable inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1B2CC1] px-5 text-xs font-bold text-white hover:bg-[#142094]"
              >
                <Sparkles size={14} />
                <span>Tanya Crestt CS AI / Admin</span>
              </button>
              <Link
                href="/products"
                className="pressable inline-flex h-10 items-center rounded-full border border-[#E2E8F0] bg-white px-5 text-xs font-bold text-[#475569] hover:bg-[#F8FAFC]"
              >
                Lihat Katalog Produk
              </Link>
            </div>
          </div>
        )}

        {/* Initial Helpful Guide (Before First Search) */}
        {!hasSearched && !loading && (
          <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-[#E8EBF1] bg-white p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF1FD] text-[#1B2CC1]">
                <Search size={18} />
              </div>
              <h3 className="mt-3 text-sm font-extrabold text-[#0F172A]">1. Masukkan Order ID / WA</h3>
              <p className="mt-1 text-xs leading-5 text-[#64748B]">
                Cukup ketik kode invoice <span className="font-mono">CRD-...</span> atau nomor WhatsApp yang digunakan saat checkout.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8EBF1] bg-white p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#16A34A]">
                <Truck size={18} />
              </div>
              <h3 className="mt-3 text-sm font-extrabold text-[#0F172A]">2. Pantau Delivery Roadmap</h3>
              <p className="mt-1 text-xs leading-5 text-[#64748B]">
                Lihat progres real-time mulai dari verifikasi pembayaran QRIS/e-wallet sampai akun 2FA atau paket fisik terkirim.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E8EBF1] bg-white p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFFBEB] text-[#D97706]">
                <Zap size={18} />
              </div>
              <h3 className="mt-3 text-sm font-extrabold text-[#0F172A]">3. Klaim Instan &amp; Bantuan Live</h3>
              <p className="mt-1 text-xs leading-5 text-[#64748B]">
                Langsung akses akun + password + 2FA + file <span className="font-mono">.txt</span> atau hubungi Crestt CS AI jika butuh bantuan.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
