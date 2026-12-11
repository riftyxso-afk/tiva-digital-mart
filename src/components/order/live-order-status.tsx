"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Copy, Download, FileText, KeyRound, Lock, ShieldCheck, Sparkles, Upload } from "lucide-react";
import { formatDeliveriesAsTxt } from "@/lib/delivery-parser";
import { orderStatusLabel, paymentStatusLabel } from "@/lib/format";
import type { OrderDelivery } from "@/types/store";

type Token = { id: string; token: string; status: string; is_used: boolean };
type LiveOrder = {
  id: string;
  order_number: string;
  payment_status: string;
  order_status: string;
  authorized?: boolean;
  has_payment_proof?: boolean;
  payment_proof_url?: string | null;
  redeem_tokens: Token[];
  order_deliveries?: OrderDelivery[];
};

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function LiveOrderStatus({ initialOrder }: { initialOrder: LiveOrder }) {
  const [order, setOrder] = useState(initialOrder);
  const [copiedId, setCopiedId] = useState("");
  const [verifyContact, setVerifyContact] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");

  const isAuthorized = order.authorized !== false;
  const hasProof = Boolean(order.has_payment_proof || order.payment_proof_url);
  const unlocked =
    isAuthorized &&
    order.payment_status === "paid" &&
    (order.order_status === "approved" || order.order_status === "completed");
  const token = unlocked ? order.redeem_tokens?.[0] : null;
  const deliveries = unlocked ? (order.order_deliveries ?? []) : [];

  async function handleVerifyBuyer(event: React.FormEvent) {
    event.preventDefault();
    if (!verifyContact.trim() || verifying) return;
    setVerifying(true);
    setVerifyError("");
    try {
      const res = await fetch(`/api/orders/${initialOrder.id}/verify-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact: verifyContact.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setVerifyError(data.error || "Data tidak cocok.");
        return;
      }
      const statusRes = await fetch(`/api/orders/${initialOrder.id}/status`, { cache: "no-store" });
      if (statusRes.ok) {
        setOrder(await statusRes.json());
      }
      setVerifyContact("");
    } catch {
      setVerifyError("Gagal memverifikasi kepemilikan pesanan.");
    } finally {
      setVerifying(false);
    }
  }

  useEffect(() => {
    const timer = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/orders/${initialOrder.id}/status`, { cache: "no-store" });
        if (response.ok) setOrder(await response.json());
      } catch {}
    }, 3500);
    return () => window.clearInterval(timer);
  }, [initialOrder.id]);

  function copyField(key: string, value: string) {
    navigator.clipboard.writeText(value).catch(() => {});
    setCopiedId(key);
    window.setTimeout(() => setCopiedId(""), 1600);
  }

  return (
    <div className="tdm-fade-up mt-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F1F5F9] pb-4">
        <div>
          <p className="text-xs text-[#64748B]">Nomor Order</p>
          <p className="mt-0.5 font-mono text-lg font-extrabold text-[#1B1C1C]">{order.order_number}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1 text-xs font-bold text-[#B45309]">
            Pembayaran: {paymentStatusLabel[order.payment_status] ?? order.payment_status}
          </span>
          <span className="rounded-lg border border-[#D5DDFB] bg-[#EEF1FD] px-3 py-1 text-xs font-bold text-[#1B2CC1]">
            Order: {orderStatusLabel[order.order_status] ?? order.order_status}
          </span>
        </div>
      </div>

      <p className="mt-3 text-xs text-[#64748B]">Status diperbarui secara otomatis setiap beberapa detik.</p>

      {!isAuthorized && (
        <form
          onSubmit={handleVerifyBuyer}
          className="mt-4 rounded-2xl border border-[#D5DDFB] bg-[#F5F7FF] p-4 sm:p-5"
        >
          <div className="flex items-start gap-2.5">
            <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[#1B2CC1]" />
            <div>
              <p className="text-sm font-extrabold text-[#18181B]">Verifikasi Kepemilikan Pesanan</p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Demi keamanan akun digital, masukkan <b>Email</b> atau <b>Nomor WhatsApp</b> yang dipakai saat checkout
                untuk melihat bukti bayar, token redeem, akun 2FA, dan file .txt.
              </p>
            </div>
          </div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              value={verifyContact}
              onChange={(e) => setVerifyContact(e.target.value)}
              placeholder="Contoh: nama@email.com atau 0812xxxxxxxx"
              className="input bg-white text-base sm:text-sm"
              required
            />
            <button
              type="submit"
              disabled={verifying}
              className="pressable h-11 shrink-0 rounded-xl bg-[#1B2CC1] px-5 text-xs font-bold text-white hover:bg-[#142094] disabled:opacity-60"
            >
              {verifying ? "Memeriksa..." : "Buka Akses Order"}
            </button>
          </div>
          {verifyError && <p className="mt-2 text-xs font-bold text-[#DC2626]">{verifyError}</p>}
        </form>
      )}

      {isAuthorized && (order.order_status === "waiting_payment" || order.order_status === "waiting_verification") && (
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <Link
            href={`/payment-instruction/${order.id}`}
            className="pressable inline-flex h-11 items-center gap-2 rounded-xl bg-[#1B2CC1] px-5 text-sm font-bold text-white hover:bg-[#16239E]"
          >
            <Upload size={15} />
            <span>
              {hasProof ? "Lihat / Ubah Bukti Transfer" : "Bayar & Kirim Bukti Transfer"}
            </span>
          </Link>
          {hasProof && (
            <span className="rounded-full bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#15803D]">
              Bukti transfer sudah masuk · Menunggu verifikasi admin
            </span>
          )}
        </div>
      )}

      {/* Unlocked Digital Account / PW / 2FA & .txt Deliveries */}
      {deliveries.length > 0 && (
        <div className="mt-5 rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5]/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-extrabold text-[#15803D]">
              <KeyRound size={16} />
              <span>Data Akun &amp; Produk Digital Kamu</span>
            </p>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  `${order.order_number}-akun.txt`,
                  formatDeliveriesAsTxt(order.order_number, deliveries),
                )
              }
              className="pressable inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 text-xs font-bold text-white hover:bg-[#15803D]"
            >
              <Download size={13} />
              <span>Download Semua (.txt)</span>
            </button>
          </div>

          <div className="mt-3.5 space-y-3">
            {deliveries.map((d) => (
              <div key={d.id} className="rounded-xl border border-[#BBF7D0] bg-white p-4">
                <p className="text-xs font-extrabold text-[#18181B]">{d.product_name}</p>

                <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                  {d.account_email && (
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F8F9FC] px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-[#71717A]">Akun / Email</p>
                        <p className="truncate font-mono text-xs font-bold text-[#18181B]">{d.account_email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyField(`${d.id}-email`, d.account_email!)}
                        className="shrink-0 text-[#1B2CC1]"
                        aria-label="Salin akun"
                      >
                        {copiedId === `${d.id}-email` ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                  )}

                  {d.account_password && (
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F8F9FC] px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-[#71717A]">Password (PW)</p>
                        <p className="truncate font-mono text-xs font-bold text-[#1B2CC1]">{d.account_password}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyField(`${d.id}-pw`, d.account_password!)}
                        className="shrink-0 text-[#1B2CC1]"
                        aria-label="Salin password"
                      >
                        {copiedId === `${d.id}-pw` ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                  )}

                  {d.two_factor_secret && (
                    <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F8F9FC] px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-[#71717A]">2FA / Secret</p>
                        <p className="truncate font-mono text-xs font-bold text-[#15803D]">{d.two_factor_secret}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyField(`${d.id}-2fa`, d.two_factor_secret!)}
                        className="shrink-0 text-[#15803D]"
                        aria-label="Salin 2FA"
                      >
                        {copiedId === `${d.id}-2fa` ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                    </div>
                  )}
                </div>

                {d.extra_note && (
                  <p className="mt-2 text-xs text-[#434653]">
                    <b>Catatan:</b> {d.extra_note}
                  </p>
                )}

                {d.txt_file_content && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E8EBF1] bg-[#F8F9FC] px-3 py-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#18181B]">
                      <FileText size={14} className="text-[#1B2CC1]" />
                      <span>{d.txt_file_name || "produk.txt"}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => downloadTextFile(d.txt_file_name || "produk.txt", d.txt_file_content!)}
                      className="pressable inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1B2CC1] px-3 text-[11px] font-bold text-white"
                    >
                      <Download size={12} />
                      <span>Download .txt</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Token Redeem Card */}
      <div
        className={`relative mt-5 overflow-hidden rounded-xl border p-5 ${
          !token
            ? "border-[#1E293B] bg-[#0F172A] text-white"
            : "border-[#D5DDFB] bg-[#EEF1FD]/70 text-[#1B1C1C]"
        }`}
      >
        {[0, 1, 2, 3, 4].map((item) => (
          <span
            key={item}
            className="tdm-particle pointer-events-none absolute h-2 w-2 rounded-full bg-[#4F6BFF]"
            style={{ left: `${14 + item * 18}%`, bottom: 10, animationDelay: `${item * 220}ms` }}
          />
        ))}
        <div className="relative z-10">
          <p className="flex items-center gap-2 text-sm font-bold">
            {!token ? <Lock size={16} /> : <Sparkles size={16} className="text-[#1B2CC1]" />}
            <span>Token Redeem Produk Digital</span>
          </p>
          {!token ? (
            <p className="mt-2 text-xs leading-5 text-white/75">
              Token &amp; detail akun terkunci. Akan terbuka otomatis di sini begitu pembayaran disetujui admin.
            </p>
          ) : (
            <>
              <p className="mt-2 font-mono text-2xl font-extrabold tracking-wider text-[#1B2CC1]">{token.token}</p>
              <p className="mt-1 text-xs text-[#434653]">Status: {token.is_used ? "Sudah digunakan" : token.status}</p>
              {!token.is_used && (
                <Link
                  href={`/redeem?token=${encodeURIComponent(token.token)}`}
                  className="pressable mt-3 inline-flex h-10 items-center rounded-xl bg-[#1B2CC1] px-4 text-xs font-bold text-white hover:bg-[#16239E]"
                >
                  Redeem Sekarang
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
