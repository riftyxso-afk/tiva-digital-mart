"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import {
  Boxes,
  Check,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  MessageCircle,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { approvePaymentAction, rejectPaymentAction, updateOrderAction } from "@/lib/actions/admin";
import { deleteOrderDeliveryAction, saveOrderDeliveryAction } from "@/lib/actions/delivery";
import { fulfillOrderFromSupplierAction } from "@/lib/actions/supplier";
import { formatDate, formatRupiah, paymentMethodLabel } from "@/lib/format";
import { createCustomerRedeemTokenMessage, whatsappUrl } from "@/lib/whatsapp";
import type { Order } from "@/types/store";
import { SUPPLIER_LINK_PREFIX } from "@/lib/supplier-shared";

type FunnelKey = "all" | "verification" | "waiting" | "approved" | "completed" | "rejected";

const payPill: Record<string, { label: string; bg: string; fg: string }> = {
  pending: { label: "Pending", bg: "bg-[#FFFBEB]", fg: "text-[#B45309]" },
  paid: { label: "Paid", bg: "bg-[#ECFDF5]", fg: "text-[#15803D]" },
  rejected: { label: "Rejected", bg: "bg-[#FEF2F2]", fg: "text-[#B91C1C]" },
  failed: { label: "Failed", bg: "bg-[#FEF2F2]", fg: "text-[#B91C1C]" },
  refunded: { label: "Refunded", bg: "bg-[#F0F2F7]", fg: "text-[#3F3F46]" },
};

export function OrdersWorkspace({
  initialOrders,
  initialSelectedId,
}: {
  initialOrders: Order[];
  initialSelectedId?: string;
}) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [funnel, setFunnel] = useState<FunnelKey>("all");
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedId && initialOrders.some((o) => o.id === initialSelectedId)
      ? initialSelectedId
      : (initialOrders[0]?.id ?? ""),
  );
  const [toast, setToast] = useState("");
  const [proofLightboxUrl, setProofLightboxUrl] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Digital delivery draft fields
  const [delivEmail, setDelivEmail] = useState("");
  const [delivPassword, setDelivPassword] = useState("");
  const [delivTwoFa, setDelivTwoFa] = useState("");
  const [delivNote, setDelivNote] = useState("");
  const [delivTxtFile, setDelivTxtFile] = useState<File | null>(null);
  const [parseTxtAccounts, setParseTxtAccounts] = useState(true);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedId) ?? orders[0] ?? null,
    [orders, selectedId],
  );

  const [paymentStatusDraft, setPaymentStatusDraft] = useState(selectedOrder?.payment_status ?? "pending");
  const [orderStatusDraft, setOrderStatusDraft] = useState(selectedOrder?.order_status ?? "waiting_payment");
  const [trackingDraft, setTrackingDraft] = useState(selectedOrder?.tracking_number ?? "");

  function selectOrder(o: Order) {
    setSelectedId(o.id);
    setPaymentStatusDraft(o.payment_status);
    setOrderStatusDraft(o.order_status);
    setTrackingDraft(o.tracking_number ?? "");
    setDelivEmail("");
    setDelivPassword("");
    setDelivTwoFa("");
    setDelivNote("");
    setDelivTxtFile(null);
  }

  function showNotice(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(""), 3200);
  }

  const counts = useMemo(
    () => ({
      all: orders.length,
      verification: orders.filter(
        (o) =>
          o.order_status === "waiting_verification" ||
          (Boolean(o.payment_proof_url) && o.payment_status === "pending"),
      ).length,
      waiting: orders.filter((o) => o.payment_status === "pending" || o.order_status === "waiting_payment").length,
      approved: orders.filter((o) => o.order_status === "approved" || o.order_status === "shipped").length,
      completed: orders.filter((o) => o.order_status === "completed").length,
      rejected: orders.filter((o) => o.payment_status === "rejected" || o.order_status === "payment_rejected").length,
    }),
    [orders],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (
        funnel === "verification" &&
        !(
          o.order_status === "waiting_verification" ||
          (Boolean(o.payment_proof_url) && o.payment_status === "pending")
        )
      ) {
        return false;
      }
      if (funnel === "waiting" && !(o.payment_status === "pending" || o.order_status === "waiting_payment"))
        return false;
      if (funnel === "approved" && !(o.order_status === "approved" || o.order_status === "shipped")) return false;
      if (funnel === "completed" && o.order_status !== "completed") return false;
      if (funnel === "rejected" && !(o.payment_status === "rejected" || o.order_status === "payment_rejected"))
        return false;
      if (methodFilter !== "all" && o.payment_method !== methodFilter) return false;
      if (
        q &&
        !o.order_number.toLowerCase().includes(q) &&
        !o.customer_name.toLowerCase().includes(q) &&
        !o.customer_phone.toLowerCase().includes(q)
      )
        return false;
      return true;
    });
  }, [orders, funnel, methodFilter, search]);

  function handleApprove() {
    if (!selectedOrder) return;
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("id", selectedOrder.id);
        const result = await approvePaymentAction(fd);
        const tokenObj = result.token;
        setOrders((prev) =>
          prev.map((o) =>
            o.id === selectedOrder.id
              ? {
                  ...o,
                  payment_status: "paid",
                  order_status: "approved",
                  redeem_tokens: [tokenObj],
                  order_deliveries: result.deliveries.length ? result.deliveries : o.order_deliveries,
                }
              : o,
          ),
        );
        setPaymentStatusDraft("paid");
        setOrderStatusDraft("approved");
        showNotice(
          `Pembayaran ${selectedOrder.order_number} disetujui! Token ${tokenObj.token} aktif${
            result.deliveries.length ? ` + ${result.deliveries.length} akun dikirim otomatis` : ""
          }.`,
        );
      } catch (error) {
        showNotice(error instanceof Error ? error.message : "Gagal menyetujui pembayaran.");
      }
    });
  }

  function handleReject() {
    if (!selectedOrder) return;
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("id", selectedOrder.id);
        await rejectPaymentAction(fd);
        setOrders((prev) =>
          prev.map((o) =>
            o.id === selectedOrder.id ? { ...o, payment_status: "rejected", order_status: "payment_rejected" } : o,
          ),
        );
        setPaymentStatusDraft("rejected");
        setOrderStatusDraft("payment_rejected");
        showNotice(`Pembayaran ${selectedOrder.order_number} ditandai ditolak.`);
      } catch (error) {
        showNotice(error instanceof Error ? error.message : "Gagal menolak pembayaran.");
      }
    });
  }

  function handleUpdateFields(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedOrder) return;
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("id", selectedOrder.id);
        fd.set("payment_status", paymentStatusDraft);
        fd.set("order_status", orderStatusDraft);
        fd.set("tracking_number", trackingDraft);
        await updateOrderAction(fd);
        setOrders((prev) =>
          prev.map((o) =>
            o.id === selectedOrder.id
              ? {
                  ...o,
                  payment_status: paymentStatusDraft as Order["payment_status"],
                  order_status: orderStatusDraft as Order["order_status"],
                  tracking_number: trackingDraft || null,
                }
              : o,
          ),
        );
        showNotice(`Status order ${selectedOrder.order_number} berhasil diperbarui.`);
      } catch (error) {
        showNotice(error instanceof Error ? error.message : "Gagal memperbarui status order.");
      }
    });
  }

  function handleSaveDelivery(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedOrder) return;
    startTransition(async () => {
      const fd = new FormData();
      fd.set("order_id", selectedOrder.id);
      fd.set("product_name", selectedOrder.order_items?.[0]?.product_name ?? "Produk Digital");
      fd.set("account_email", delivEmail);
      fd.set("account_password", delivPassword);
      fd.set("two_factor_secret", delivTwoFa);
      fd.set("extra_note", delivNote);
      fd.set("parse_txt_accounts", parseTxtAccounts ? "1" : "0");
      if (delivTxtFile) {
        fd.set("txt_file", delivTxtFile);
        fd.set("txt_file_name", delivTxtFile.name);
      }

      const res = await saveOrderDeliveryAction(fd);
      if (!res.ok) {
        showNotice(res.error);
        return;
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === selectedOrder.id
            ? { ...o, order_deliveries: [...(o.order_deliveries ?? []), ...res.deliveries] }
            : o,
        ),
      );
      setDelivEmail("");
      setDelivPassword("");
      setDelivTwoFa("");
      setDelivNote("");
      setDelivTxtFile(null);
      showNotice(`Data produk (${res.deliveries.length} item) berhasil disimpan & dikirim ke halaman order customer!`);
    });
  }

  function handleDeleteDelivery(deliveryId: string) {
    if (!selectedOrder) return;
    startTransition(async () => {
      await deleteOrderDeliveryAction(deliveryId, selectedOrder.id);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === selectedOrder.id
            ? { ...o, order_deliveries: (o.order_deliveries ?? []).filter((d) => d.id !== deliveryId) }
            : o,
        ),
      );
      showNotice("Item pengiriman dihapus.");
    });
  }

  function handleFulfillSupplier() {
    if (!selectedOrder) return;
    startTransition(async () => {
      const res = await fulfillOrderFromSupplierAction(selectedOrder.id);
      if (!res.ok) {
        showNotice(res.error);
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === selectedOrder.id
            ? {
                ...o,
                payment_status: "paid",
                order_status: "approved",
                order_deliveries: [...(o.order_deliveries ?? []), ...res.deliveries],
              }
            : o,
        ),
      );
      setPaymentStatusDraft("paid");
      setOrderStatusDraft("approved");
      showNotice(res.message);
    });
  }

  function exportCsv() {
    const header = ["Order ID", "Customer", "Phone", "Method", "Total", "Payment", "Status", "Tracking"];
    const rows = orders.map((o) => [
      o.order_number,
      `"${o.customer_name.replaceAll('"', '""')}"`,
      o.customer_phone,
      o.payment_method,
      o.total,
      o.payment_status,
      o.order_status,
      o.tracking_number ?? "",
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

  const activeToken = selectedOrder?.redeem_tokens?.[0];
  const hasSupplierItem = Boolean(
    selectedOrder?.order_items?.some((item) => item.supplier_link?.startsWith(SUPPLIER_LINK_PREFIX)),
  );
  const waHref = selectedOrder
    ? whatsappUrl(
        activeToken
          ? createCustomerRedeemTokenMessage(selectedOrder, activeToken.token)
          : `Halo ${selectedOrder.customer_name}, terkait pesanan ${selectedOrder.order_number} di Crestt Digital.`,
        selectedOrder.customer_phone,
      )
    : "#";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-[28px]">
            Orders, Verifikasi Bukti TF &amp; Pengiriman Akun
          </h1>
          <p className="mt-1 text-sm text-[#71717A]">
            Verifikasi bukti transfer QRIS/GoPay/ShopeePay/DANA/OVO/Bank, approve pembayaran, kirim akun (PW &amp; 2FA)
            atau file .txt, dan auto-order supplier.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={exportCsv}
            className="pressable inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E8EBF1] bg-white px-4 text-xs font-bold text-[#18181B] shadow-xs hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
          >
            <Download size={14} />
            <span>Export Laporan</span>
          </button>
          <Link
            href="/checkout"
            className="pressable inline-flex h-10 items-center rounded-full bg-[#1B2CC1] px-5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(27,44,193,0.24)] hover:bg-[#142094]"
          >
            + Buat Order Baru
          </Link>
        </div>
      </div>

      {toast && (
        <div className="tdm-slide-in flex items-center gap-2 rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-bold text-[#15803D]">
          <Check size={15} />
          <span>{toast}</span>
        </div>
      )}

      {/* Status Funnel Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["all", `Semua Order (${counts.all})`, "bg-[#18181B] text-white", "bg-white text-[#3F3F46] border border-[#E8EBF1]"],
            ["verification", `Bukti TF Masuk (${counts.verification})`, "bg-[#7C3AED] text-white", "bg-[#F5F3FF] text-[#6D28D9]"],
            ["waiting", `Menunggu Bayar (${counts.waiting})`, "bg-[#D97706] text-white", "bg-[#FFFBEB] text-[#B45309]"],
            ["approved", `Approved / Token (${counts.approved})`, "bg-[#1B2CC1] text-white", "bg-[#EEF1FD] text-[#1B2CC1]"],
            ["completed", `Selesai (${counts.completed})`, "bg-[#16A34A] text-white", "bg-[#ECFDF5] text-[#15803D]"],
            ["rejected", `Ditolak (${counts.rejected})`, "bg-[#DC2626] text-white", "bg-[#FEF2F2] text-[#B91C1C]"],
          ] as const
        ).map(([key, label, activeCls, idleCls]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFunnel(key)}
            className={`pressable rounded-full px-4 py-2 text-xs font-bold transition-colors ${
              funnel === key ? activeCls : idleCls
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main Split Workspace */}
      <div className="grid gap-4 xl:grid-cols-[1fr_450px]">
        {/* Left: Orders Table */}
        <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1">
              <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A1A1AA]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nomor order, nama, atau WhatsApp..."
                className="h-10 w-full rounded-full border border-[#E8EBF1] bg-[#F7F8FB] pl-10 pr-4 text-xs outline-none focus:border-[#1B2CC1] focus:bg-white"
              />
            </div>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              aria-label="Filter metode pembayaran"
              className="h-10 rounded-full border border-[#E8EBF1] bg-white px-4 text-xs font-semibold text-[#18181B] outline-none focus:border-[#1B2CC1]"
            >
              <option value="all">Semua Metode</option>
              <option value="qris">QRIS</option>
              <option value="gopay">GoPay</option>
              <option value="shopeepay">ShopeePay</option>
              <option value="dana">DANA</option>
              <option value="ovo">OVO</option>
              <option value="transfer_bank">Transfer Bank</option>
            </select>
          </div>

          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[660px] space-y-1.5">
              <div className="grid grid-cols-[110px_1fr_90px_96px_90px_108px] items-center gap-2.5 rounded-xl bg-[#F7F8FB] px-3.5 py-2.5 text-[11px] font-bold text-[#71717A]">
                <span>Order ID</span>
                <span>Customer &amp; Produk</span>
                <span>Metode</span>
                <span>Total</span>
                <span>Pembayaran</span>
                <span>Status</span>
              </div>

              {filtered.map((order) => {
                const selected = selectedOrder?.id === order.id;
                const pBadge = payPill[order.payment_status] ?? payPill.pending;
                const itemName = order.order_items?.[0]?.product_name ?? "Produk";
                const hasProof = Boolean(order.payment_proof_url);

                return (
                  <div
                    key={order.id}
                    onClick={() => selectOrder(order)}
                    className={`grid cursor-pointer grid-cols-[110px_1fr_90px_96px_90px_108px] items-center gap-2.5 rounded-[14px] border px-3.5 py-3.5 text-xs transition-colors ${
                      selected
                        ? "border-[#D2DBFA] bg-[#EEF1FD]/75"
                        : "border-[#E8EBF1] bg-white hover:bg-[#FAFBFD]"
                    }`}
                  >
                    <div>
                      <span className="font-mono font-bold text-[#18181B]">{order.order_number}</span>
                      {hasProof && (
                        <span className="mt-0.5 block w-fit rounded bg-[#F5F3FF] px-1.5 py-0.5 text-[9px] font-bold text-[#6D28D9]">
                          Bukti TF ✓
                        </span>
                      )}
                    </div>
                    <span className="truncate font-semibold text-[#3F3F46]">
                      {order.customer_name} · <span className="font-normal text-[#71717A]">{itemName}</span>
                    </span>
                    <span>
                      <span className="rounded-full bg-[#F0F2F7] px-2.5 py-0.5 text-[10px] font-bold text-[#18181B]">
                        {paymentMethodLabel[order.payment_method] ?? order.payment_method.replace("_", " ")}
                      </span>
                    </span>
                    <span className="font-extrabold text-[#1B2CC1] tabular-nums">{formatRupiah(order.total)}</span>
                    <span>
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${pBadge.bg} ${pBadge.fg}`}>
                        {pBadge.label}
                      </span>
                    </span>
                    <span className="truncate font-semibold capitalize text-[#3F3F46]">
                      {order.order_status.replaceAll("_", " ")}
                    </span>
                  </div>
                );
              })}

              {filtered.length === 0 && (
                <div className="rounded-xl border border-dashed border-[#E8EBF1] py-10 text-center text-xs text-[#71717A]">
                  Belum ada pesanan yang cocok dengan filter ini.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Order Action, Proof & Account Delivery Drawer */}
        {selectedOrder && (
          <aside className="flex flex-col gap-4 rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-mono text-lg font-extrabold text-[#18181B]">{selectedOrder.order_number}</h2>
                <p className="text-[11px] text-[#71717A]">{formatDate(selectedOrder.created_at)}</p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  payPill[selectedOrder.payment_status]?.bg ?? "bg-[#FFFBEB]"
                } ${payPill[selectedOrder.payment_status]?.fg ?? "text-[#B45309]"}`}
              >
                {payPill[selectedOrder.payment_status]?.label ?? selectedOrder.payment_status}
              </span>
            </div>

            {/* Buyer Summary Box */}
            <Link
              href="/admin/crm"
              className="rounded-[14px] border border-[#E8EBF1] bg-[#F7F8FB] p-3.5 transition-colors hover:border-[#1B2CC1]/30"
            >
              <p className="text-xs font-bold text-[#18181B]">
                {selectedOrder.customer_name} ({selectedOrder.customer_phone})
              </p>
              <p className="mt-0.5 text-[11px] text-[#71717A]">
                {selectedOrder.order_items?.map((i) => `${i.product_name} ×${i.quantity}`).join(", ") || "Produk"}
              </p>
              <div className="mt-2.5 flex items-center justify-between border-t border-[#E8EBF1] pt-2">
                <span className="text-[11px] font-semibold text-[#71717A]">
                  Total ({paymentMethodLabel[selectedOrder.payment_method] ?? selectedOrder.payment_method})
                </span>
                <span className="text-base font-extrabold text-[#1B2CC1] tabular-nums">
                  {formatRupiah(selectedOrder.total)}
                </span>
              </div>
            </Link>

            {/* Real Uploaded Payment Proof Viewer */}
            <div className="rounded-[14px] border border-[#E8EBF1] bg-[#F7F8FB] p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#18181B]">Bukti Transfer Pembayaran</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    selectedOrder.payment_proof_url
                      ? "bg-[#ECFDF5] text-[#15803D]"
                      : "bg-[#FFFBEB] text-[#B45309]"
                  }`}
                >
                  {selectedOrder.payment_proof_url ? "Sudah Diunggah" : "Belum Diunggah"}
                </span>
              </div>

              {selectedOrder.payment_proof_url ? (
                <div className="mt-2.5 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setProofLightboxUrl(selectedOrder.payment_proof_url)}
                    className="shrink-0 overflow-hidden rounded-xl border border-[#E8EBF1] bg-white"
                  >
                    <Image
                      src={selectedOrder.payment_proof_url}
                      alt="Bukti transfer"
                      width={56}
                      height={56}
                      unoptimized
                      className="h-14 w-14 object-cover"
                    />
                  </button>
                  <div className="min-w-0 flex-1 text-[11px]">
                    <p className="font-bold text-[#18181B]">
                      {selectedOrder.payment_proof_note || "Screenshot bukti transfer"}
                    </p>
                    <p className="text-[10px] text-[#71717A]">
                      {selectedOrder.payment_proof_submitted_at
                        ? `Masuk: ${formatDate(selectedOrder.payment_proof_submitted_at)}`
                        : `Nominal: ${formatRupiah(selectedOrder.total)}`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProofLightboxUrl(selectedOrder.payment_proof_url)}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-[#E8EBF1] bg-white px-3 text-[11px] font-bold text-[#1B2CC1]"
                  >
                    <span>Perbesar</span>
                    <ExternalLink size={11} />
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-[11px] text-[#71717A]">
                  Pembeli belum mengunggah screenshot bukti transfer di halaman pembayaran.
                </p>
              )}
            </div>

            {/* Digital Account (Email / PW / 2FA) & .txt Delivery Panel */}
            <div className="rounded-2xl border border-[#D2DBFA] bg-[#EEF1FD]/45 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-[#1B2CC1]">
                  <KeyRound size={14} />
                  <span>Pengiriman Produk (Akun / PW / 2FA &amp; .txt)</span>
                </p>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#1B2CC1]">
                  {selectedOrder.order_deliveries?.length ?? 0} terkirim
                </span>
              </div>

              {hasSupplierItem && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleFulfillSupplier}
                  className="pressable mt-2.5 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#18181B] text-[11px] font-bold text-white hover:bg-[#27272A] disabled:opacity-50"
                >
                  <Boxes size={13} />
                  <span>Ambil Otomatis dari Supplier aisubs &amp; Kirim</span>
                </button>
              )}

              {/* Already Delivered Items */}
              {(selectedOrder.order_deliveries?.length ?? 0) > 0 && (
                <div className="mt-3 space-y-2">
                  {selectedOrder.order_deliveries!.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-[#D2DBFA] bg-white p-2.5 text-[11px]"
                    >
                      <div className="min-w-0 flex-1 space-y-0.5 font-mono">
                        {d.account_email && (
                          <p className="truncate font-bold text-[#18181B]">
                            Akun: {d.account_email}
                          </p>
                        )}
                        {d.account_password && (
                          <p className="truncate text-[#1B2CC1]">PW: {d.account_password}</p>
                        )}
                        {d.two_factor_secret && (
                          <p className="truncate text-[#15803D]">2FA: {d.two_factor_secret}</p>
                        )}
                        {d.txt_file_name && (
                          <p className="inline-flex items-center gap-1 text-[10px] text-[#6D28D9]">
                            <FileText size={11} />
                            <span>{d.txt_file_name}</span>
                          </p>
                        )}
                        {d.extra_note && (
                          <p className="font-sans text-[10px] text-[#71717A]">{d.extra_note}</p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteDelivery(d.id)}
                        aria-label="Hapus item pengiriman"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Delivery Form */}
              <form onSubmit={handleSaveDelivery} className="mt-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={delivEmail}
                    onChange={(e) => setDelivEmail(e.target.value)}
                    placeholder="Akun / Email"
                    className="input h-9 bg-white font-mono text-[11px]"
                  />
                  <input
                    value={delivPassword}
                    onChange={(e) => setDelivPassword(e.target.value)}
                    placeholder="Password (PW)"
                    className="input h-9 bg-white font-mono text-[11px]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={delivTwoFa}
                    onChange={(e) => setDelivTwoFa(e.target.value)}
                    placeholder="Kode / Secret 2FA"
                    className="input h-9 bg-white font-mono text-[11px]"
                  />
                  <input
                    value={delivNote}
                    onChange={(e) => setDelivNote(e.target.value)}
                    placeholder="Catatan / PIN (opsional)"
                    className="input h-9 bg-white text-[11px]"
                  />
                </div>

                <div className="rounded-xl border border-dashed border-[#1B2CC1]/30 bg-white p-2.5">
                  <label className="flex cursor-pointer items-center gap-2 text-[11px] font-bold text-[#1B2CC1]">
                    <Upload size={13} />
                    <span>{delivTxtFile ? delivTxtFile.name : "Upload File .txt Pengiriman (opsional)"}</span>
                    <input
                      type="file"
                      accept=".txt,text/plain"
                      onChange={(e) => setDelivTxtFile(e.target.files?.[0] ?? null)}
                      className="hidden"
                    />
                  </label>
                  {delivTxtFile && (
                    <label className="mt-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-[#52525B]">
                      <input
                        type="checkbox"
                        checked={parseTxtAccounts}
                        onChange={(e) => setParseTxtAccounts(e.target.checked)}
                        className="accent-[#1B2CC1]"
                      />
                      <span>Otomatis parse baris file .txt ke format Akun | PW | 2FA</span>
                    </label>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isPending || (!delivEmail.trim() && !delivPassword.trim() && !delivTxtFile)}
                  className="pressable flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-[#1B2CC1] text-xs font-bold text-white hover:bg-[#142094] disabled:opacity-50"
                >
                  <Send size={12} />
                  <span>Simpan &amp; Kirim Data Produk ke Customer</span>
                </button>
              </form>
            </div>

            {/* Cobalt Redeem Token Card */}
            <div className="rounded-2xl bg-gradient-to-br from-[#1B2CC1] to-[#3449E8] p-4 text-white">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#E0E7FF]">Redeem Token Otomatis</span>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold">14 Hari</span>
              </div>
              <p className="mt-2 font-mono text-xl font-extrabold tracking-widest">
                {activeToken ? activeToken.token : "CRESTT-••••-••••"}
              </p>
              <p className="mt-1 text-[11px] text-[#E0E7FF]">
                {activeToken
                  ? `Status: ${activeToken.is_used ? "Sudah diklaim" : "Aktif & siap diklaim"}`
                  : "Token otomatis terbit begitu pembayaran di-approve"}
              </p>
            </div>

            {/* Status Update Form */}
            <form onSubmit={handleUpdateFields} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                  <span>Status Pembayaran</span>
                  <select
                    value={paymentStatusDraft}
                    onChange={(e) => setPaymentStatusDraft(e.target.value as Order["payment_status"])}
                    className="input h-10 rounded-xl bg-[#F7F8FB] text-xs"
                  >
                    {["pending", "paid", "rejected", "failed", "refunded"].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                  <span>Status Order</span>
                  <select
                    value={orderStatusDraft}
                    onChange={(e) => setOrderStatusDraft(e.target.value as Order["order_status"])}
                    className="input h-10 rounded-xl bg-[#F7F8FB] text-xs"
                  >
                    {[
                      "waiting_payment",
                      "waiting_verification",
                      "pending",
                      "approved",
                      "processing",
                      "shipped",
                      "completed",
                      "payment_rejected",
                      "cancelled",
                    ].map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Nomor Resi (khusus produk fisik)</span>
                <div className="flex gap-2">
                  <input
                    value={trackingDraft}
                    onChange={(e) => setTrackingDraft(e.target.value)}
                    placeholder="Resi ekspedisi (Opsional)"
                    className="input h-10 rounded-xl bg-[#F7F8FB] font-mono text-xs"
                  />
                  <button
                    type="submit"
                    disabled={isPending}
                    className="pressable shrink-0 rounded-xl bg-[#18181B] px-4 text-xs font-bold text-white hover:bg-[#27272A]"
                  >
                    Update
                  </button>
                </div>
              </label>
            </form>

            {/* Primary Approve / WA / Reject Buttons */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                disabled={isPending}
                onClick={handleApprove}
                className="pressable flex h-11 w-full items-center justify-center rounded-full bg-[#16A34A] text-xs font-bold text-white hover:bg-[#15803D] disabled:opacity-60"
              >
                Approve &amp; Aktifkan Token (+ Kirim Stok)
              </button>

              <div className="flex items-center gap-2">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="pressable flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1B2CC1] text-xs font-bold text-white hover:bg-[#142094]"
                >
                  <MessageCircle size={14} />
                  <span>Kirim WA Customer</span>
                </a>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleReject}
                  className="pressable h-10 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-4 text-xs font-bold text-[#B91C1C] hover:bg-[#DC2626] hover:text-white"
                >
                  Reject
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Payment Proof Lightbox Modal */}
      {proofLightboxUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setProofLightboxUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] max-w-2xl overflow-hidden rounded-2xl bg-white p-3 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setProofLightboxUrl(null)}
              aria-label="Tutup preview"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white"
            >
              <X size={16} />
            </button>
            <Image
              src={proofLightboxUrl}
              alt="Preview bukti transfer"
              width={900}
              height={900}
              unoptimized
              className="max-h-[82vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
