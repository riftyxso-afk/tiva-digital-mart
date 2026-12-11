"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  ShieldAlert,
  Ticket,
} from "lucide-react";
import { formatDeliveriesAsTxt } from "@/lib/delivery-parser";
import type { OrderDelivery } from "@/types/store";

type RedeemResult = {
  order_number?: string;
  products?: {
    name: string;
    digital_file_url: string | null;
    digital_delivery_note: string | null;
    delivery_file_name?: string | null;
    delivery_file_content?: string | null;
  }[];
  deliveries?: OrderDelivery[];
};

function downloadTxt(fileName: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export default function RedeemPage() {
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const [result, setResult] = useState<RedeemResult | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const tokenParam = new URLSearchParams(window.location.search).get("token");
      if (tokenParam) setToken(tokenParam.toUpperCase());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function copyValue(key: string, value: string) {
    navigator.clipboard.writeText(value).catch(() => {});
    setCopiedId(key);
    window.setTimeout(() => setCopiedId(""), 1600);
  }

  function redeem() {
    setError("");
    setResult(null);
    startTransition(async () => {
      const response = await fetch("/api/redeem/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) setError(data.error || "Redeem gagal.");
      else setResult(data);
    });
  }

  return (
    <section className="section-shell max-w-3xl py-8">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-[#64748B]">
        <Link href="/" className="hover:text-[#1B2CC1]">
          Beranda
        </Link>
        <ChevronRight size={13} />
        <span className="font-semibold text-[#1B1C1C]">Redeem Produk</span>
      </nav>

      <div className="tdm-fade-up rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-8">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF1FD] text-[#1B2CC1]">
            <Ticket size={22} />
          </div>
          <div>
            <span className="inline-flex rounded-md bg-[#EEF1FD] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#1B2CC1]">
              Akses Aset &amp; Akun Digital
            </span>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#1B1C1C]">
              Redeem Produk Digital
            </h1>
            <p className="mt-1 text-sm text-[#64748B]">
              Masukkan kode token dari halaman Status Pesanan atau WhatsApp admin untuk membuka akun (Email, PW, 2FA),
              file .txt, dan tautan produk digitalmu.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4 text-xs leading-5 text-[#92400E]">
          <p className="flex items-center gap-1.5 font-bold">
            <ShieldAlert size={15} />
            Ketentuan Keamanan Token
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Setiap token hanya berlaku untuk 1 kali klaim.</li>
            <li>Token aktif selama 14 hari sejak pembayaran disetujui admin.</li>
            <li>Segera salin atau download file .txt kredensial akun setelah berhasil klaim.</li>
          </ul>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="relative">
            <KeyRound size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              value={token}
              onChange={(event) => setToken(event.target.value.toUpperCase())}
              placeholder="CRESTT-XXXX-XXXX"
              className="input pl-10 font-mono font-semibold uppercase tracking-wider"
            />
          </div>
          <button
            type="button"
            onClick={redeem}
            disabled={!token || isPending}
            className="pressable inline-flex h-11 items-center justify-center rounded-xl bg-[#1B2CC1] px-6 text-sm font-bold text-white hover:bg-[#16239E] disabled:cursor-not-allowed disabled:bg-[#CBD5E1]"
          >
            {isPending ? "Memproses..." : "Klaim Produk"}
          </button>
        </div>

        {error && (
          <p className="tdm-shake mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm font-semibold text-[#DC2626]">
            {error}
          </p>
        )}
      </div>

      {result && (
        <div className="tdm-fade-up mt-5 space-y-4 rounded-2xl border border-[#BBF7D0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2.5 text-[#15803D]">
                <CheckCircle2 size={22} />
                <h2 className="text-lg font-extrabold text-[#1B1C1C]">Redeem Berhasil</h2>
              </div>
              <p className="mt-1 text-xs text-[#64748B]">
                Nomor Order: <b className="font-mono text-[#1B1C1C]">{result.order_number}</b>
              </p>
            </div>

            {(result.deliveries?.length ?? 0) > 0 && (
              <button
                type="button"
                onClick={() =>
                  downloadTxt(
                    `${result.order_number || "crestt"}-akun.txt`,
                    formatDeliveriesAsTxt(result.order_number || "ORDER", result.deliveries!),
                  )
                }
                className="pressable inline-flex h-10 items-center gap-2 rounded-xl bg-[#16A34A] px-4 text-xs font-bold text-white hover:bg-[#15803D]"
              >
                <Download size={14} />
                <span>Download Semua (.txt)</span>
              </button>
            )}
          </div>

          {/* Account Credentials & .txt Deliveries */}
          {(result.deliveries?.length ?? 0) > 0 && (
            <div className="grid gap-3">
              {result.deliveries!.map((d) => (
                <div key={d.id} className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF5]/50 p-4">
                  <p className="text-sm font-bold text-[#1B1C1C]">{d.product_name}</p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {d.account_email && (
                      <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold text-[#71717A]">Akun / Email</p>
                          <p className="truncate font-mono text-xs font-bold text-[#18181B]">{d.account_email}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyValue(`${d.id}-em`, d.account_email!)}
                          className="text-[#1B2CC1]"
                        >
                          {copiedId === `${d.id}-em` ? <Check size={14} /> : <Copy size={14} />}
                        </button>
                      </div>
                    )}
                    {d.account_password && (
                      <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold text-[#71717A]">Password (PW)</p>
                          <p className="truncate font-mono text-xs font-bold text-[#1B2CC1]">{d.account_password}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyValue(`${d.id}-pw`, d.account_password!)}
                          className="text-[#1B2CC1]"
                        >
                          {copiedId === `${d.id}-pw` ? <Check size={14} /> : <Copy size={14} />}
                        </button>
                      </div>
                    )}
                    {d.two_factor_secret && (
                      <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold text-[#71717A]">2FA / Secret</p>
                          <p className="truncate font-mono text-xs font-bold text-[#15803D]">{d.two_factor_secret}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyValue(`${d.id}-2fa`, d.two_factor_secret!)}
                          className="text-[#15803D]"
                        >
                          {copiedId === `${d.id}-2fa` ? <Check size={14} /> : <Copy size={14} />}
                        </button>
                      </div>
                    )}
                  </div>
                  {d.extra_note && (
                    <p className="mt-2.5 text-xs text-[#434653]">
                      <b>Catatan:</b> {d.extra_note}
                    </p>
                  )}
                  {d.txt_file_content && (
                    <button
                      type="button"
                      onClick={() => downloadTxt(d.txt_file_name || "produk.txt", d.txt_file_content!)}
                      className="pressable mt-3 inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#1B2CC1] px-4 text-xs font-bold text-white"
                    >
                      <FileText size={13} />
                      <span>Download {d.txt_file_name || "produk.txt"}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Product Links & Product-level .txt */}
          {(result.products?.length ?? 0) > 0 && (
            <div className="grid gap-3">
              {result.products!.map((product) => (
                <div key={product.name} className="rounded-xl border border-[#D5DDFB] bg-[#EEF1FD]/50 p-4">
                  <p className="text-sm font-bold text-[#1B1C1C]">{product.name}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {product.digital_file_url && (
                      <a
                        href={product.digital_file_url}
                        target="_blank"
                        rel="noreferrer"
                        className="pressable inline-flex h-10 items-center gap-2 rounded-xl bg-[#1B2CC1] px-4 text-xs font-bold text-white hover:bg-[#16239E]"
                      >
                        <span>Buka / Download Produk</span>
                        <ExternalLink size={14} />
                      </a>
                    )}
                    {product.delivery_file_content && (
                      <button
                        type="button"
                        onClick={() =>
                          downloadTxt(product.delivery_file_name || `${product.name}.txt`, product.delivery_file_content!)
                        }
                        className="pressable inline-flex h-10 items-center gap-2 rounded-xl bg-[#18181B] px-4 text-xs font-bold text-white"
                      >
                        <Download size={14} />
                        <span>Download {product.delivery_file_name || "file.txt"}</span>
                      </button>
                    )}
                  </div>
                  {product.digital_delivery_note && (
                    <p className="mt-2.5 text-xs leading-5 text-[#434653]">{product.digital_delivery_note}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
