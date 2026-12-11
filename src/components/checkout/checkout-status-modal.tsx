"use client";

import Link from "next/link";
import { Check, Send, X } from "lucide-react";
import { formatRupiah } from "@/lib/format";

export type CheckoutModalState =
  | { phase: "idle" }
  | { phase: "processing"; paymentMethod: string; total: number }
  | {
      phase: "success";
      orderId: string;
      orderNumber: string;
      paymentMethod: string;
      total: number;
      createdAt: string;
    }
  | {
      phase: "failed";
      orderNumber: string;
      paymentMethod: string;
      total: number;
      reason: string;
    };

const methodLabels: Record<string, string> = {
  qris: "QRIS Dinamis",
  transfer_bank: "Transfer Bank",
  dana: "DANA",
  ovo: "OVO",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
};

function formatShortDateTime(iso: string) {
  const date = new Date(iso);
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yy = String(date.getFullYear()).slice(-2);
  const hh = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  return `${dd}/${mm}/${yy} ${hh}:${min}`;
}

export function CheckoutStatusModal({
  state,
  onClose,
  onRetry,
}: {
  state: CheckoutModalState;
  onClose: () => void;
  onRetry: () => void;
}) {
  if (state.phase === "idle") return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
    >
      <div className="tdm-pop w-full max-w-[448px] rounded-[32px] border border-[#E8EBF1] bg-white px-7 pb-7 pt-4 text-center shadow-[0_24px_64px_-8px_rgba(15,23,42,0.28)]">
        {/* Top drag handle bar (Exact Reference Image 2 & 3 detail) */}
        <div className="mx-auto mb-6 h-1.5 w-12 rounded-full bg-[#E5E7EB]" />

        {/* PHASE 1: PROCESSING */}
        {state.phase === "processing" && (
          <div className="py-6">
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#ECFDF5]">
              <div className="tdm-pulse-soft flex h-16 w-16 items-center justify-center rounded-full bg-[#18B458]/15 text-[#18B458]">
                <Send size={34} className="-rotate-6 fill-current" />
              </div>
            </div>

            <h2 className="mt-6 text-2xl font-extrabold tracking-tight text-[#18181B]">Processing...</h2>
            <p className="mt-2 text-sm text-[#71717A]">
              Pesanan &amp; pembayaran{" "}
              <b className="text-[#18181B]">{methodLabels[state.paymentMethod] ?? state.paymentMethod}</b> kamu sedang
              diproses
            </p>

            <div className="mx-auto mt-6 h-1.5 w-64 overflow-hidden rounded-full bg-[#F0F2F7]">
              <div className="tdm-pulse-soft h-full w-2/3 rounded-full bg-gradient-to-r from-[#1B2CC1] to-[#18B458]" />
            </div>
            <p className="mt-3 text-xs font-medium text-[#A1A1AA] tabular-nums">
              Total {formatRupiah(state.total)} · Mohon tunggu sebentar
            </p>
          </div>
        )}

        {/* PHASE 2: SUCCESS */}
        {state.phase === "success" && (
          <div>
            <div className="mx-auto flex h-[74px] w-[74px] items-center justify-center rounded-[24px] border-2 border-[#6EE7B7] bg-[#A7F3D0] text-[#15803D]">
              <Check size={34} strokeWidth={3} className="tdm-check-pop" />
            </div>

            <h2 className="mt-5 text-[23px] font-extrabold leading-tight tracking-tight text-[#18181B]">
              Pesanan Berhasil Dikirim!
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[#71717A]">
              Pesananmu sudah tercatat di sistem. Selesaikan pembayaran untuk langsung mengaktifkan token redeem.
            </p>

            <div className="mt-5 rounded-[18px] border border-[#E8EBF1] bg-[#F7F8FB] px-4 py-1 text-left">
              <div className="flex items-center justify-between border-b border-[#E8EBF1] py-3 text-xs sm:text-[13px]">
                <span className="font-medium text-[#A1A1AA]">Order ID</span>
                <span className="font-mono font-bold text-[#18181B]">{state.orderNumber}</span>
              </div>
              <div className="flex items-center justify-between border-b border-[#E8EBF1] py-3 text-xs sm:text-[13px]">
                <span className="font-medium text-[#A1A1AA]">Metode Pembayaran</span>
                <span className="font-bold text-[#18181B]">
                  {methodLabels[state.paymentMethod] ?? state.paymentMethod}
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-[#E8EBF1] py-3 text-xs sm:text-[13px]">
                <span className="font-medium text-[#A1A1AA]">Tanggal &amp; Waktu</span>
                <span className="font-mono font-bold text-[#18181B] tabular-nums">
                  {formatShortDateTime(state.createdAt)}
                </span>
              </div>
              <div className="flex items-center justify-between py-3 text-xs sm:text-[13px]">
                <span className="font-medium text-[#A1A1AA]">Total Pembayaran</span>
                <span className="font-extrabold text-[#1B2CC1] tabular-nums">{formatRupiah(state.total)}</span>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <Link
                href={`/payment-instruction/${state.orderId}`}
                onClick={onClose}
                className="pressable flex h-12 w-full items-center justify-center rounded-2xl bg-[#18181B] text-sm font-bold text-white hover:bg-[#27272A]"
              >
                Lihat Instruksi Pembayaran
              </Link>
              <Link
                href="/products"
                onClick={onClose}
                className="pressable flex h-10 w-full items-center justify-center rounded-xl bg-[#F7F8FB] text-xs font-semibold text-[#71717A] hover:text-[#18181B]"
              >
                Kembali ke Katalog
              </Link>
            </div>
          </div>
        )}

        {/* PHASE 3: FAILED */}
        {state.phase === "failed" && (
          <div>
            <div className="mx-auto flex h-[74px] w-[74px] items-center justify-center rounded-[24px] border-2 border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]">
              <X size={34} strokeWidth={3} className="tdm-shake" />
            </div>

            <h2 className="mt-5 text-[23px] font-extrabold leading-tight tracking-tight text-[#18181B]">
              Checkout Gagal Diproses
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-[#71717A]">
              Transaksi belum dapat diselesaikan. Periksa kembali data atau coba ulangi pembayaran.
            </p>

            <div className="mt-5 rounded-[18px] border border-[#E8EBF1] bg-[#F7F8FB] px-4 py-1 text-left">
              <div className="flex items-center justify-between border-b border-[#E8EBF1] py-3 text-xs sm:text-[13px]">
                <span className="font-medium text-[#A1A1AA]">Order ID</span>
                <span className="font-mono font-bold text-[#18181B]">{state.orderNumber}</span>
              </div>
              <div className="flex items-center justify-between border-b border-[#E8EBF1] py-3 text-xs sm:text-[13px]">
                <span className="font-medium text-[#A1A1AA]">Status</span>
                <span className="font-bold text-[#DC2626]">Pembayaran Gagal</span>
              </div>
              <div className="flex items-center justify-between gap-4 border-b border-[#E8EBF1] py-3 text-xs sm:text-[13px]">
                <span className="shrink-0 font-medium text-[#A1A1AA]">Alasan</span>
                <span className="text-right font-semibold text-[#18181B]">{state.reason}</span>
              </div>
              <div className="flex items-center justify-between py-3 text-xs sm:text-[13px]">
                <span className="font-medium text-[#A1A1AA]">Total Tagihan</span>
                <span className="font-extrabold text-[#18181B] tabular-nums">{formatRupiah(state.total)}</span>
              </div>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                type="button"
                onClick={onRetry}
                className="pressable flex h-12 w-full items-center justify-center rounded-2xl bg-[#18181B] text-sm font-bold text-white hover:bg-[#27272A]"
              >
                Coba Bayar Lagi
              </button>
              <button
                type="button"
                onClick={onClose}
                className="pressable flex h-11 w-full items-center justify-center rounded-xl bg-[#EEF1FD] text-xs font-bold text-[#1B2CC1] hover:bg-[#D2DBFA]"
              >
                Ubah Metode Pembayaran
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
