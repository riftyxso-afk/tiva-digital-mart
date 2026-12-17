"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, CheckCircle2, Clock, Copy, ExternalLink, LoaderCircle, QrCode, RefreshCw } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import type { KqrisPaymentView } from "@/lib/kqris-payments";

type Status = "pending" | "paid" | "expired" | "none";

const POLL_MS = 5_000;

function secondsLeft(expiresAt: string | null): number | null {
  if (!expiresAt) return null;
  return Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
}

function formatCountdown(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function KqrisPaymentPanel({
  orderId,
  orderNumber,
  initialPayment,
  initialError,
}: {
  orderId: string;
  orderNumber: string;
  initialPayment: KqrisPaymentView | null;
  initialError: string | null;
}) {
  const router = useRouter();
  const [payment, setPayment] = useState<KqrisPaymentView | null>(initialPayment);
  const [status, setStatus] = useState<Status>(initialPayment?.status ?? "none");
  const [error, setError] = useState<string | null>(initialError);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(() => secondsLeft(initialPayment?.expires_at ?? null));
  const redirectedRef = useRef(false);

  const applyResponse = useCallback((data: { status?: Status; payment?: KqrisPaymentView | null }) => {
    if (data.payment) {
      setPayment(data.payment);
      setRemaining(secondsLeft(data.payment.expires_at));
    }
    if (data.status) setStatus(data.status);
  }, []);

  // Poll while the QRIS is waiting for payment.
  useEffect(() => {
    if (status !== "pending") return;
    let cancelled = false;
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/api/orders/${orderId}/kqris`, { cache: "no-store" });
        if (!res.ok || cancelled) return;
        applyResponse(await res.json());
      } catch {
        // Network hiccup: the next tick retries.
      }
    };
    const id = window.setInterval(tick, POLL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [status, orderId, applyResponse]);

  // Countdown; when it hits zero, ask the server once more (a last-second payment may still land).
  useEffect(() => {
    if (status !== "pending" || remaining == null) return;
    if (remaining <= 0) {
      fetch(`/api/orders/${orderId}/kqris`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data?.status === "paid") applyResponse(data);
          else setStatus("expired");
        })
        .catch(() => setStatus("expired"));
      return;
    }
    const id = window.setTimeout(() => setRemaining(secondsLeft(payment?.expires_at ?? null)), 1000);
    return () => window.clearTimeout(id);
  }, [status, remaining, payment?.expires_at, orderId, applyResponse]);

  useEffect(() => {
    if (status !== "paid" || redirectedRef.current) return;
    redirectedRef.current = true;
    const id = window.setTimeout(() => router.push(`/order/${orderId}`), 1800);
    return () => window.clearTimeout(id);
  }, [status, orderId, router]);

  async function createQris() {
    setCreating(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/kqris`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal membuat QRIS. Coba lagi.");
        return;
      }
      applyResponse(data);
    } catch {
      setError("Koneksi terputus. Coba lagi.");
    } finally {
      setCreating(false);
    }
  }

  async function copyAmount() {
    if (!payment) return;
    try {
      await navigator.clipboard.writeText(String(payment.amount));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard blocked: the amount is still visible on screen.
    }
  }

  if (status === "paid") {
    return (
      <div className="rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-6" role="status">
        <div className="flex items-start gap-3">
          <CheckCircle2 size={24} className="mt-0.5 shrink-0 text-[#16A34A]" />
          <div>
            <h2 className="text-base font-extrabold text-[#14532D]">Pembayaran diterima</h2>
            <p className="mt-1 text-xs leading-5 text-[#166534]">
              Pembayaran order <b className="font-mono">{orderNumber}</b> sudah terverifikasi otomatis. Mengalihkan ke
              halaman Status Pesanan untuk mengambil produk…
            </p>
          </div>
        </div>
      </div>
    );
  }

  const showQr = status === "pending" && payment;

  return (
    <div className="rounded-2xl border border-[#D5DDFB] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 rounded-full bg-[#1B2CC1] px-2.5 py-0.5 text-[10px] font-bold text-white">
          <QrCode size={11} />
          QRIS Otomatis
        </span>
        {showQr && remaining != null && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
              remaining <= 60 ? "bg-[#FEF2F2] text-[#DC2626]" : "bg-[#F4F6FA] text-[#434653]"
            }`}
            aria-label="Sisa waktu pembayaran"
          >
            <Clock size={11} />
            {formatCountdown(remaining)}
          </span>
        )}
      </div>

      {showQr ? (
        <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-start">
          <div className="w-56 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-2">
            {payment.qris_url ? (
              <Image
                src={payment.qris_url}
                alt={`QRIS pembayaran order ${orderNumber}`}
                width={260}
                height={260}
                unoptimized
                priority
                className="h-auto w-full rounded-lg object-contain"
              />
            ) : (
              <div className="flex aspect-square items-center justify-center text-center text-xs text-[#64748B]">
                Gambar QR tidak tersedia. Gunakan tombol halaman pembayaran.
              </div>
            )}
          </div>

          <div className="w-full flex-1 space-y-3 text-center sm:text-left">
            <div>
              <p className="text-xs font-semibold text-[#64748B]">Bayar tepat</p>
              <div className="mt-0.5 flex items-center justify-center gap-2 sm:justify-start">
                <p className="font-mono text-3xl font-extrabold tracking-tight text-[#1B2CC1] tabular-nums">
                  {formatRupiah(payment.amount)}
                </p>
                <button
                  type="button"
                  onClick={copyAmount}
                  className="pressable inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#434653] hover:bg-[#F8F9FC]"
                  aria-label="Salin nominal"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
              {payment.unique_code > 0 && (
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Tagihan {formatRupiah(payment.requested_amount)} + kode unik {formatRupiah(payment.unique_code)}
                </p>
              )}
            </div>

            <ol className="space-y-1 text-left text-xs leading-5 text-[#434653]">
              <li>1. Buka m-Banking atau e-wallet (GoPay, ShopeePay, DANA, OVO, dll).</li>
              <li>2. Pilih Scan / Bayar QRIS, lalu scan kode di samping.</li>
              <li>3. Pastikan nominal sama persis, lalu konfirmasi.</li>
            </ol>

            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1B2CC1]" aria-live="polite">
              <LoaderCircle size={12} className="animate-spin" />
              Menunggu pembayaran, status dicek otomatis
            </p>

            {payment.payment_link && (
              <a
                href={payment.payment_link}
                target="_blank"
                rel="noreferrer"
                className="pressable flex h-10 items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 text-xs font-bold text-[#1B1C1C] hover:bg-[#F8F9FC] sm:inline-flex"
              >
                <ExternalLink size={14} />
                Buka halaman pembayaran
              </a>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-4">
          <h2 className="text-base font-extrabold text-[#1B1C1C]">
            {status === "expired" ? "QRIS sudah kedaluwarsa" : "QRIS belum dibuat"}
          </h2>
          <p className="mt-1 text-xs leading-5 text-[#64748B]">
            {status === "expired"
              ? "Setiap QRIS berlaku 15 menit. Kalau Anda sudah membayar sebelum kedaluwarsa, tunggu sebentar atau unggah bukti di bawah. Kalau belum, buat QRIS baru."
              : "Buat QRIS dengan nominal pas untuk order ini. Pembayaran akan terverifikasi otomatis."}
          </p>
          <button
            type="button"
            onClick={createQris}
            disabled={creating}
            className="pressable mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-[#1B2CC1] px-5 text-sm font-bold text-white hover:bg-[#16239E] disabled:opacity-60"
          >
            {creating ? <LoaderCircle size={16} className="animate-spin" /> : <RefreshCw size={16} />}
            {status === "expired" ? "Buat QRIS baru" : "Tampilkan QRIS"}
          </button>
        </div>
      )}

      {error && (
        <p className="mt-4 rounded-xl bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#B91C1C]" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
