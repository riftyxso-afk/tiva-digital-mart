"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { ArrowUpRight, Check, Download, ExternalLink, Plus, Search, Trash2 } from "lucide-react";
import { deleteOrdersAction } from "@/lib/actions/admin";
import { formatRupiah, orderStatusLabel } from "@/lib/format";
import type { CrmCustomer, Order, Product, PromoCode } from "@/types/store";

const statusDot: Record<string, { label: string; dot: string }> = {
  approved: { label: "Approved", dot: "bg-[#16A34A]" },
  completed: { label: "Completed", dot: "bg-[#16A34A]" },
  waiting_payment: { label: "Waiting Pay", dot: "bg-[#D97706]" },
  pending: { label: "Pending", dot: "bg-[#D97706]" },
  processing: { label: "Processing", dot: "bg-[#1B2CC1]" },
  shipped: { label: "Shipped", dot: "bg-[#1B2CC1]" },
  payment_rejected: { label: "Rejected", dot: "bg-[#DC2626]" },
  cancelled: { label: "Cancelled", dot: "bg-[#DC2626]" },
};

const monthNames = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function OverviewDashboard({
  adminName,
  orders,
  products,
  customers,
  promoCodes,
}: {
  adminName: string;
  orders: Order[];
  products: Product[];
  customers: CrmCustomer[];
  promoCodes: PromoCode[];
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [isDeleting, startDelete] = useTransition();
  const router = useRouter();

  const paidOrders = useMemo(() => orders.filter((o) => o.payment_status === "paid"), [orders]);
  const totalRevenue = useMemo(() => paidOrders.reduce((s, o) => s + o.total, 0), [paidOrders]);

  const currentMonthRevenue = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    return paidOrders
      .filter((o) => {
        const d = new Date(o.created_at);
        return d.getFullYear() === y && d.getMonth() === m;
      })
      .reduce((s, o) => s + o.total, 0);
  }, [paidOrders]);

  const pendingCount = useMemo(
    () => orders.filter((o) => o.payment_status === "pending" || o.order_status === "waiting_payment").length,
    [orders],
  );
  const activeTokens = useMemo(
    () => orders.reduce((s, o) => s + (o.redeem_tokens?.filter((t) => t.status === "active").length ?? 0), 0),
    [orders],
  );
  const activePromo = useMemo(() => promoCodes.find((p) => p.is_active) ?? null, [promoCodes]);

  const monthlyChart = useMemo(() => {
    const now = new Date();
    const buckets: { key: string; month: string; modal: number; profit: number }[] = [];
    for (let i = 7; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        month: monthNames[d.getMonth()],
        modal: 0,
        profit: 0,
      });
    }
    const map = new Map(buckets.map((b) => [b.key, b]));
    for (const order of paidOrders) {
      const d = new Date(order.created_at);
      const bucket = map.get(`${d.getFullYear()}-${d.getMonth()}`);
      if (!bucket) continue;
      const cost = (order.order_items ?? []).reduce(
        (sum, item) => sum + (item.cost_price ?? 0) * item.quantity,
        0,
      );
      const profit = Math.max(0, order.total - cost);
      bucket.modal += cost;
      bucket.profit += profit;
    }
    return buckets;
  }, [paidOrders]);

  const maxChartTotal = useMemo(
    () => Math.max(1, ...monthlyChart.map((b) => b.modal + b.profit)),
    [monthlyChart],
  );

  const targetGoal = 50000000;
  const achieved = Math.min(targetGoal, currentMonthRevenue);
  const progressPct = Math.min(100, Math.round((achieved / targetGoal) * 100));

  const channels = useMemo(() => {
    const qris = paidOrders.filter((o) => o.payment_method === "qris");
    const bank = paidOrders.filter((o) => o.payment_method === "transfer_bank");
    const ew = paidOrders.filter((o) => !["qris", "transfer_bank"].includes(o.payment_method));
    return [
      {
        name: "QRIS",
        total: qris.reduce((s, o) => s + o.total, 0),
        count: qris.length,
      },
      {
        name: "Bank",
        total: bank.reduce((s, o) => s + o.total, 0),
        count: bank.length,
      },
      {
        name: "E-Wallet",
        total: ew.reduce((s, o) => s + o.total, 0),
        count: ew.length,
      },
    ];
  }, [paidOrders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = statusFilter === "all" || o.order_status === statusFilter;
      const matchQ =
        !q ||
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        (o.order_items?.[0]?.product_name ?? "").toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [orders, search, statusFilter]);

  function deleteOrders(ids: string[]) {
    const targets = orders.filter((o) => ids.includes(o.id));
    if (!targets.length) return;
    const label = targets.length === 1 ? `pesanan ${targets[0].order_number}` : `${targets.length} pesanan`;
    const ok = window.confirm(
      `Hapus ${label}? Item, token, pengiriman, dan data QRIS-nya ikut terhapus, dan tidak bisa dikembalikan.\n\nTotal pesanan dan data pelanggan CRM akan dihitung ulang. Pelanggan yang tidak punya pesanan lagi akan dihapus dari CRM.`,
    );
    if (!ok) return;
    startDelete(async () => {
      const res = await deleteOrdersAction(targets.map((o) => o.id));
      if (!res.ok) {
        setNotice({ tone: "error", text: res.error });
        return;
      }
      setSelectedIds((prev) => prev.filter((id) => !ids.includes(id)));
      setNotice({
        tone: "ok",
        text: `${res.deleted} pesanan dihapus. CRM: ${res.crmUpdated} pelanggan diperbarui, ${res.crmRemoved} dihapus.`,
      });
      router.refresh();
    });
  }

  function toggleRow(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function exportCsv() {
    const header = ["Order ID", "Customer", "WhatsApp", "Metode", "Total", "Payment Status", "Order Status", "Date"];
    const rows = orders.map((o) => [
      o.order_number,
      `"${o.customer_name.replaceAll('"', '""')}"`,
      o.customer_phone,
      o.payment_method,
      o.total,
      o.payment_status,
      o.order_status,
      o.created_at,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `crestt-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Greeting Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-[28px]">
            Halo, {adminName}
          </h1>
          <p className="mt-1 text-sm text-[#71717A]">
            Pantau omzet, pesanan masuk, pelanggan CRM, dan inventaris produk secara real-time dari Neon Postgres.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="pressable inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E8EBF1] bg-white px-4 text-xs font-bold text-[#18181B] shadow-xs hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
          >
            <span>Lihat Storefront</span>
            <ExternalLink size={13} />
          </Link>
          <Link
            href="/admin/products"
            className="pressable inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1B2CC1] px-5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(27,44,193,0.24)] hover:bg-[#142094]"
          >
            <Plus size={14} />
            <span>Tambah Produk</span>
          </Link>
        </div>
      </div>

      {/* Top 3-Column Bento Row */}
      <div className="grid gap-4 xl:grid-cols-[395px_390px_1fr]">
        {/* Left: Total Balance & Payment Channels */}
        <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#71717A]">Total Omzet Terbayar</span>
            <span className="rounded-full border border-[#E8EBF1] bg-[#F7F8FB] px-2.5 py-1 text-[11px] font-bold text-[#18181B]">
              IDR
            </span>
          </div>

          <p className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#18181B] tabular-nums">
            {formatRupiah(totalRevenue)}
          </p>

          <div className="mt-2 flex items-center gap-2 text-xs">
            <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 font-bold text-[#15803D] tabular-nums">
              {paidOrders.length} lunas
            </span>
            <span className="text-[#71717A]">dari {orders.length} total pesanan</span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link
              href="/admin/orders"
              className="pressable flex h-10 items-center justify-center rounded-full bg-[#18181B] text-xs font-bold text-white hover:bg-[#27272A]"
            >
              Approve Order
            </Link>
            <button
              type="button"
              onClick={exportCsv}
              className="pressable inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#F0F2F7] text-xs font-bold text-[#18181B] hover:bg-[#E4E7F0]"
            >
              <Download size={13} />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="mt-4">
            <p className="text-xs font-bold text-[#18181B]">
              Channel Bayar <span className="font-medium text-[#71717A]">| 3 metode aktif</span>
            </p>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {channels.map((ch) => (
                <div
                  key={ch.name}
                  className="rounded-[14px] border border-[#E8EBF1] bg-[#F7F8FB] p-2.5"
                >
                  <span className="inline-block rounded-full bg-[#EEF1FD] px-2 py-0.5 text-[10px] font-bold text-[#1B2CC1]">
                    {ch.name}
                  </span>
                  <p className="mt-1.5 truncate text-xs font-extrabold text-[#18181B] tabular-nums">
                    {formatRupiah(ch.total)}
                  </p>
                  <p className="text-[10px] text-[#71717A] tabular-nums">{ch.count} transaksi</p>
                  <p className="mt-1 text-[10px] font-bold text-[#16A34A]">Active</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Center: 2x2 KPI Grid */}
        <div className="grid grid-cols-2 gap-3 rounded-[22px] border border-[#E8EBF1] bg-white p-4 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
          <Link
            href="/admin/orders"
            className="pressable flex flex-col justify-between rounded-[18px] bg-gradient-to-br from-[#1B2CC1] to-[#3B5BFF] p-4 text-white shadow-[0_10px_24px_-4px_rgba(27,44,193,0.3)]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#E0E7FF]">Omzet Bulan Ini</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15">
                <ArrowUpRight size={14} />
              </span>
            </div>
            <p className="my-3 text-xl font-extrabold tracking-tight tabular-nums sm:text-2xl">
              {formatRupiah(currentMonthRevenue)}
            </p>
            <div className="flex items-center gap-1.5 text-[10px]">
              <span className="rounded-full bg-white/15 px-2 py-0.5 font-bold text-white">Live DB</span>
              <span className="text-[#E0E7FF]">Bulan berjalan</span>
            </div>
          </Link>

          <Link
            href="/admin/orders"
            className="pressable flex flex-col justify-between rounded-[18px] border border-[#E8EBF1] bg-[#F7F8FB] p-4 hover:border-[#1B2CC1]/30"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#71717A]">Total Pesanan</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E8EBF1] bg-white text-[#1B2CC1]">
                <span className="h-2 w-2 rounded-full bg-[#1B2CC1]" />
              </span>
            </div>
            <p className="my-3 text-2xl font-extrabold text-[#18181B] tabular-nums">{orders.length}</p>
            <div className="flex items-center gap-1.5 text-[10px]">
              <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 font-bold text-[#15803D]">
                {paidOrders.length} lunas
              </span>
              <span className="text-[#71717A]">Tercatat</span>
            </div>
          </Link>

          <Link
            href="/admin/crm"
            className="pressable flex flex-col justify-between rounded-[18px] border border-[#E8EBF1] bg-[#F7F8FB] p-4 hover:border-[#1B2CC1]/30"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#71717A]">Pelanggan CRM</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E8EBF1] bg-white text-[#1B2CC1]">
                <span className="h-2 w-2 rounded-full bg-[#1B2CC1]" />
              </span>
            </div>
            <p className="my-3 text-2xl font-extrabold text-[#18181B] tabular-nums">{customers.length}</p>
            <div className="flex items-center gap-1.5 text-[10px]">
              <span className="rounded-full bg-[#EEF1FD] px-2 py-0.5 font-bold text-[#1B2CC1]">
                {products.length} produk
              </span>
              <span className="text-[#71717A]">Katalog</span>
            </div>
          </Link>

          <Link
            href="/admin/orders"
            className="pressable flex flex-col justify-between rounded-[18px] border border-[#E8EBF1] bg-[#F7F8FB] p-4 hover:border-[#1B2CC1]/30"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#71717A]">Pending Review</span>
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E8EBF1] bg-white">
                <span className="h-2 w-2 rounded-full bg-[#D97706]" />
              </span>
            </div>
            <p className="my-3 text-2xl font-extrabold text-[#18181B] tabular-nums">{pendingCount}</p>
            <div className="flex items-center gap-1.5 text-[10px]">
              <span className="rounded-full bg-[#FFFBEB] px-2 py-0.5 font-bold text-[#B45309]">
                {pendingCount > 0 ? "Perlu cek" : "Aman"}
              </span>
              <span className="text-[#71717A]">Verifikasi</span>
            </div>
          </Link>
        </div>

        {/* Right: Profit & Modal 8-Month Stacked Bar Chart (Real Postgres Orders) */}
        <div className="flex flex-col rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
          <div>
            <h2 className="text-[15px] font-bold text-[#18181B]">Total Pendapatan</h2>
            <p className="text-xs text-[#71717A]">Performa omzet &amp; margin 8 bulan terakhir</p>
          </div>

          <div className="mt-3 flex flex-1 flex-col rounded-2xl border border-[#E8EBF1] bg-[#F7F8FB] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#18181B]">Profit &amp; Modal</span>
              <div className="flex items-center gap-1.5 text-[10px] font-bold">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF1FD] px-2 py-0.5 text-[#1B2CC1]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1B2CC1]" />
                  Profit
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F0F2F7] px-2 py-0.5 text-[#18181B]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#18181B]" />
                  Modal
                </span>
              </div>
            </div>

            <div className="mt-4 flex flex-1 items-end gap-2">
              <div className="grid flex-1 grid-cols-8 items-end gap-2">
                {monthlyChart.map((bar) => {
                  const isHovered = hoveredMonth === bar.key;
                  const profitPx = bar.profit > 0 ? Math.max(8, Math.round((bar.profit / maxChartTotal) * 110)) : 4;
                  const modalPx = bar.modal > 0 ? Math.max(6, Math.round((bar.modal / maxChartTotal) * 110)) : 0;
                  return (
                    <div
                      key={bar.key}
                      onMouseEnter={() => setHoveredMonth(bar.key)}
                      onMouseLeave={() => setHoveredMonth(null)}
                      className="relative flex flex-col items-center gap-1"
                    >
                      {isHovered && (
                        <div className="absolute -top-11 z-10 whitespace-nowrap rounded-lg bg-[#18181B] px-2 py-1 text-[10px] font-bold text-white shadow-md tabular-nums">
                          {formatRupiah(bar.profit)} / {formatRupiah(bar.modal)}
                        </div>
                      )}
                      <div className="flex h-32 w-full flex-col items-center justify-end gap-1">
                        <div
                          className={`w-full max-w-[26px] rounded-md transition-transform duration-150 ${
                            bar.profit > 0
                              ? "bg-gradient-to-b from-[#3B5BFF] to-[#1B2CC1]"
                              : "bg-[#E2E6EE]"
                          }`}
                          style={{
                            height: `${profitPx}px`,
                            transform: isHovered ? "scaleY(1.04)" : undefined,
                          }}
                        />
                        {modalPx > 0 && (
                          <div
                            className="w-full max-w-[26px] rounded-md bg-[#18181B]"
                            style={{ height: `${modalPx}px` }}
                          />
                        )}
                      </div>
                      <span className="text-[10px] font-semibold text-[#71717A]">{bar.month}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 2-Column Bento Row */}
      <div className="grid gap-4 xl:grid-cols-[395px_1fr]">
        {/* Left Stack: Target Progress + Promo & Token Dual Cards */}
        <div className="space-y-4">
          <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#18181B]">Target Omzet Bulanan</h2>
              <span className="rounded-full bg-[#EEF1FD] px-2.5 py-0.5 text-[11px] font-bold text-[#1B2CC1] tabular-nums">
                {progressPct}% Tercapai
              </span>
            </div>
            <div className="mt-3.5 h-3 w-full overflow-hidden rounded-full bg-[#F0F2F7]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1B2CC1] to-[#4F6BFF]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-xs tabular-nums">
              <span className="font-bold text-[#18181B]">{formatRupiah(achieved)} tercapai</span>
              <span className="text-[#71717A]">Target {formatRupiah(targetGoal)}</span>
            </div>
          </div>

          <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#18181B]">Promo &amp; Token Aktif</h2>
              <Link
                href="/admin/promo-codes"
                className="pressable rounded-full bg-[#F0F2F7] px-3 py-1 text-[11px] font-bold text-[#18181B] hover:bg-[#EEF1FD] hover:text-[#1B2CC1]"
              >
                + Buat Baru
              </Link>
            </div>

            <div className="mt-3.5 grid grid-cols-2 gap-3">
              <Link
                href="/admin/promo-codes"
                className="pressable flex h-[132px] flex-col justify-between rounded-[18px] bg-gradient-to-br from-[#18181B] to-[#2E2E36] p-3.5 text-white"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#18181B]">
                    {activePromo ? "Active" : "Kosong"}
                  </span>
                  <span className="text-[11px] font-extrabold text-[#C7D2FE]">
                    {activePromo
                      ? activePromo.discount_type === "percent"
                        ? `${activePromo.discount_value}% OFF`
                        : formatRupiah(activePromo.discount_value)
                      : "—"}
                  </span>
                </div>
                <p className="truncate font-mono text-sm font-extrabold tracking-wide">
                  {activePromo?.code ?? "Belum ada promo"}
                </p>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#D4D4D8]">
                    {activePromo?.requires_share_proof ? "Share Proof" : "Kupon Toko"}
                  </span>
                  <span className="font-semibold text-white">{promoCodes.length} kupon</span>
                </div>
              </Link>

              <Link
                href="/admin/orders"
                className="pressable flex h-[132px] flex-col justify-between rounded-[18px] bg-gradient-to-br from-[#1B2CC1] to-[#3B5BFF] p-3.5 text-white"
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#1B2CC1]">Active</span>
                  <span className="text-[10px] font-extrabold text-[#DBEAFE]">AUTO</span>
                </div>
                <p className="text-base font-extrabold tabular-nums">{activeTokens} Token</p>
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-[#E0E7FF]">Berlaku 14 hari</span>
                  <span className="font-semibold text-white">Digital</span>
                </div>
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Recent Orders & Activities Table */}
        <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-bold text-[#18181B]">Recent Orders &amp; Activities</h2>

            <div className="flex flex-wrap items-center gap-2">
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => deleteOrders(selectedIds)}
                  className="pressable inline-flex h-9 items-center gap-1.5 rounded-full bg-[#DC2626] px-3.5 text-xs font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
                >
                  <Trash2 size={13} />
                  <span>{isDeleting ? "Menghapus..." : `Hapus ${selectedIds.length} terpilih`}</span>
                </button>
              )}
              <div className="relative">
                <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#A1A1AA]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari order atau pelanggan..."
                  className="h-9 w-52 rounded-full border border-[#E8EBF1] bg-[#F7F8FB] pl-9 pr-3 text-xs text-[#18181B] outline-none placeholder:text-[#A1A1AA] focus:border-[#1B2CC1] focus:bg-white"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter status order"
                className="h-9 rounded-full border border-[#E8EBF1] bg-white px-3 text-xs font-semibold text-[#18181B] outline-none focus:border-[#1B2CC1]"
              >
                <option value="all">Semua Status</option>
                <option value="waiting_payment">Waiting Pay</option>
                <option value="approved">Approved</option>
                <option value="shipped">Shipped</option>
                <option value="completed">Completed</option>
                <option value="payment_rejected">Rejected</option>
              </select>
            </div>
          </div>

          {notice && (
            <div
              role="status"
              className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                notice.tone === "ok"
                  ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]"
                  : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
              }`}
            >
              {notice.text}
            </div>
          )}

          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[700px] space-y-1.5">
              <div className="grid grid-cols-[28px_110px_1fr_98px_112px_110px_32px] items-center gap-3 rounded-xl bg-[#F7F8FB] px-3.5 py-2.5 text-[11px] font-bold text-[#71717A]">
                <span />
                <span>Order ID</span>
                <span>Customer &amp; Produk</span>
                <span>Total</span>
                <span>Status</span>
                <span>Tanggal</span>
                <span />
              </div>

              {filteredOrders.slice(0, 6).map((order) => {
                const checked = selectedIds.includes(order.id);
                const st = statusDot[order.order_status] ?? {
                  label: orderStatusLabel[order.order_status] ?? order.order_status,
                  dot: "bg-[#71717A]",
                };
                const productName = order.order_items?.[0]?.product_name ?? "Pesanan";

                return (
                  <div
                    key={order.id}
                    className={`grid grid-cols-[28px_110px_1fr_98px_112px_110px_32px] items-center gap-3 rounded-xl border px-3.5 py-3 text-xs transition-colors ${
                      checked
                        ? "border-[#D2DBFA] bg-[#EEF1FD]/70"
                        : "border-[#E8EBF1] bg-white hover:bg-[#FAFBFD]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleRow(order.id)}
                      aria-label={`Pilih ${order.order_number}`}
                      className={`flex h-4 w-4 items-center justify-center rounded border ${
                        checked ? "border-[#18181B] bg-[#18181B] text-white" : "border-[#D7DCE6] bg-white"
                      }`}
                    >
                      {checked && <Check size={11} strokeWidth={3} />}
                    </button>

                    <Link
                      href={`/admin/orders?selected=${encodeURIComponent(order.id)}`}
                      className="font-mono font-bold text-[#18181B] hover:text-[#1B2CC1]"
                    >
                      {order.order_number}
                    </Link>

                    <Link
                      href={`/admin/orders?selected=${encodeURIComponent(order.id)}`}
                      className="truncate font-semibold text-[#3F3F46] hover:text-[#1B2CC1]"
                    >
                      {order.customer_name} · <span className="font-normal text-[#71717A]">{productName}</span>
                    </Link>

                    <span className="font-extrabold text-[#1B2CC1] tabular-nums">{formatRupiah(order.total)}</span>

                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#18181B]">
                      <span className={`h-2 w-2 rounded-full ${st.dot}`} />
                      {st.label}
                    </span>

                    <span className="text-[11px] text-[#71717A] tabular-nums">
                      {new Date(order.created_at).toLocaleDateString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>

                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => deleteOrders([order.id])}
                      aria-label={`Hapus ${order.order_number}`}
                      title="Hapus pesanan"
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#A1A1AA] hover:bg-[#FEF2F2] hover:text-[#DC2626] disabled:opacity-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}

              {filteredOrders.length === 0 && (
                <div className="rounded-xl border border-dashed border-[#E8EBF1] py-10 text-center text-xs text-[#71717A]">
                  Belum ada pesanan di database. Pesanan baru dari checkout akan muncul otomatis di sini.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
