"use client";

import Image from "next/image";
import { useState } from "react";
import { Check, CheckCircle2, Copy, QrCode, Smartphone, Upload, Wallet } from "lucide-react";
import { formatRupiah, paymentMethodLabel } from "@/lib/format";
import type { SiteSettings } from "@/types/store";

type ChannelKey = "qris" | "gopay" | "shopeepay" | "dana" | "ovo" | "transfer_bank";

export function PaymentProofUploader({
  orderId,
  orderNumber,
  initialMethod,
  total,
  settings,
  initialProofUrl,
  initialProofNote,
  initialSubmittedAt,
}: {
  orderId: string;
  orderNumber: string;
  initialMethod: string;
  total: number;
  settings: SiteSettings;
  initialProofUrl?: string | null;
  initialProofNote?: string | null;
  initialSubmittedAt?: string | null;
}) {
  const normalizedInitial: ChannelKey =
    (["qris", "gopay", "shopeepay", "dana", "ovo", "transfer_bank"] as const).includes(
      initialMethod as ChannelKey,
    )
      ? (initialMethod as ChannelKey)
      : "qris";

  const [activeChannel, setActiveChannel] = useState<ChannelKey>(normalizedInitial);
  const [copiedKey, setCopiedKey] = useState("");
  const [proofUrl, setProofUrl] = useState<string | null>(initialProofUrl ?? null);
  const [proofNote, setProofNote] = useState<string>(initialProofNote ?? "");
  const [submittedAt, setSubmittedAt] = useState<string | null>(initialSubmittedAt ?? null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  function copyValue(key: string, value: string) {
    if (!value) return;
    navigator.clipboard.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(""), 1800);
  }

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    setError("");
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setPreviewUrl(typeof reader.result === "string" ? reader.result : null);
      reader.readAsDataURL(file);
    } else {
      setPreviewUrl(null);
    }
  }

  async function handleSubmitProof(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedFile) {
      setError("Pilih gambar screenshot bukti transfer terlebih dahulu.");
      return;
    }
    setUploading(true);
    setError("");
    setSuccessMsg("");
    try {
      const fd = new FormData();
      fd.set("proof_file", selectedFile);
      fd.set("proof_note", proofNote.trim());
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/payment-proof`, {
        method: "POST",
        body: fd,
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        payment_proof_url?: string;
        payment_proof_submitted_at?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal mengirim bukti transfer.");
        return;
      }
      setProofUrl(data.payment_proof_url ?? previewUrl);
      setSubmittedAt(data.payment_proof_submitted_at ?? new Date().toISOString());
      setSelectedFile(null);
      setPreviewUrl(null);
      setSuccessMsg("Bukti transfer berhasil terkirim! Admin sedang memverifikasi pembayaranmu.");
    } catch {
      setError("Gagal menghubungi server. Coba lagi beberapa saat.");
    } finally {
      setUploading(false);
    }
  }

  const channelTabs: { key: ChannelKey; label: string; logo: string }[] = [
    { key: "qris", label: "QRIS", logo: "/images/payments/qris.svg" },
    { key: "gopay", label: "GoPay", logo: "/images/payments/gopay.svg" },
    { key: "shopeepay", label: "ShopeePay", logo: "/images/payments/shopeepay.svg" },
    { key: "dana", label: "DANA", logo: "/images/payments/dana.svg" },
    { key: "ovo", label: "OVO", logo: "/images/payments/ovo.svg" },
    { key: "transfer_bank", label: "Transfer Bank", logo: "/images/payments/bca.svg" },
  ];

  const numberInfo: Record<Exclude<ChannelKey, "qris">, { title: string; number: string; holder: string }> = {
    gopay: {
      title: "Transfer GoPay",
      number: settings.gopayNumber || settings.ewalletNumber || "",
      holder: settings.gopayName || settings.accountName || settings.brandText,
    },
    shopeepay: {
      title: "Transfer ShopeePay",
      number: settings.shopeepayNumber || settings.ewalletNumber || "",
      holder: settings.shopeepayName || settings.accountName || settings.brandText,
    },
    dana: {
      title: "Transfer DANA",
      number: settings.danaNumber || settings.ewalletNumber || "",
      holder: settings.danaName || settings.accountName || settings.brandText,
    },
    ovo: {
      title: "Transfer OVO",
      number: settings.ovoNumber || settings.ewalletNumber || "",
      holder: settings.ovoName || settings.accountName || settings.brandText,
    },
    transfer_bank: {
      title: `Transfer Bank ${settings.bankName || ""}`.trim(),
      number: settings.accountNumber || "",
      holder: settings.accountName || settings.brandText,
    },
  };

  return (
    <div className="space-y-5">
      {/* Payment Destination Switcher */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#1B1C1C]">Tujuan Pembayaran</h2>
            <p className="text-xs text-[#64748B]">
              Metode pilihanmu: <b className="text-[#1B2CC1]">{paymentMethodLabel[initialMethod] ?? initialMethod}</b> ·
              Transfer sesuai nominal exact di bawah
            </p>
          </div>
          <button
            type="button"
            onClick={() => copyValue("total", String(total))}
            className="pressable inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#D2DBFA] bg-[#EEF1FD] px-3 text-xs font-bold text-[#1B2CC1] hover:bg-[#D2DBFA]"
          >
            {copiedKey === "total" ? <Check size={13} /> : <Copy size={13} />}
            <span className="tabular-nums">{formatRupiah(total)}</span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {channelTabs.map((tab) => {
            const active = activeChannel === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveChannel(tab.key)}
                className={`pressable inline-flex h-10 items-center gap-2 rounded-xl border px-3 transition-all ${
                  active
                    ? "border-[#1B2CC1] bg-[#EEF1FD] ring-1 ring-[#1B2CC1]/20"
                    : "border-[#E5E7EB] bg-white hover:border-[#1B2CC1]/40"
                }`}
              >
                <Image
                  src={tab.logo}
                  alt={tab.label}
                  width={68}
                  height={20}
                  unoptimized
                  className="h-4 w-auto object-contain"
                />
                {tab.key === "transfer_bank" && (
                  <span className="text-[11px] font-bold text-[#434653]">Bank</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Channel Details */}
        <div className="mt-4 rounded-2xl border border-[#D5DDFB] bg-[#EEF1FD]/45 p-5">
          {activeChannel === "qris" ? (
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
              {settings.qrisImageUrl ? (
                <div className="w-52 shrink-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-white p-2 shadow-xs">
                  <Image
                    src={settings.qrisImageUrl}
                    alt="QRIS Pembayaran"
                    width={240}
                    height={240}
                    unoptimized
                    className="h-auto w-full rounded-lg object-contain"
                  />
                </div>
              ) : (
                <div className="flex h-44 w-44 shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-[#1B2CC1]/40 bg-white p-4 text-center">
                  <QrCode size={36} className="text-[#1B2CC1]" />
                  <p className="mt-2 text-[11px] font-semibold text-[#64748B]">
                    Gambar QRIS belum diunggah di Admin Settings
                  </p>
                </div>
              )}

              <div className="flex-1 space-y-2 text-center sm:text-left">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#1B2CC1] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  <QrCode size={11} />
                  QRIS All Payment
                </span>
                <h3 className="text-base font-extrabold text-[#1B1C1C]">Scan QRIS ({settings.brandText})</h3>
                <p className="text-xs leading-5 text-[#434653]">
                  Buka aplikasi m-Banking, GoPay, ShopeePay, DANA, OVO, atau LinkAja lalu scan QR di samping dengan
                  nominal tepat <b className="font-mono text-[#1B2CC1]">{formatRupiah(total)}</b>.
                </p>
                <p className="text-[11px] text-[#64748B]">
                  Order: <b className="font-mono text-[#1B1C1C]">{orderNumber}</b>
                </p>
              </div>
            </div>
          ) : (
            (() => {
              const info = numberInfo[activeChannel];
              return (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#1B2CC1] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      {activeChannel === "transfer_bank" ? <Wallet size={11} /> : <Smartphone size={11} />}
                      {info.title}
                    </span>
                    <p className="font-mono text-2xl font-extrabold tracking-wide text-[#1B1C1C]">
                      {info.number || "Nomor belum diatur di Admin Settings"}
                    </p>
                    <p className="text-xs text-[#434653]">
                      Atas Nama: <b className="text-[#1B1C1C]">{info.holder}</b>
                    </p>
                  </div>

                  {info.number && (
                    <button
                      type="button"
                      onClick={() => copyValue(activeChannel, info.number)}
                      className="pressable inline-flex h-10 items-center gap-2 rounded-xl bg-[#1B2CC1] px-4 text-xs font-bold text-white hover:bg-[#16239E]"
                    >
                      {copiedKey === activeChannel ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedKey === activeChannel ? "Nomor Disalin!" : "Salin Nomor"}</span>
                    </button>
                  )}
                </div>
              );
            })()
          )}
        </div>
      </div>

      {/* Upload & Kirim Bukti Sudah Transfer */}
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#1B1C1C]">Kirim Bukti Sudah Transfer</h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Upload screenshot bukti pembayaran agar pesananmu langsung masuk antrean verifikasi admin.
            </p>
          </div>
          {proofUrl && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-3 py-1 text-xs font-bold text-[#15803D]">
              <CheckCircle2 size={14} />
              Bukti Terkirim
            </span>
          )}
        </div>

        {proofUrl && (
          <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5]/60 p-4">
            <a href={proofUrl} target="_blank" rel="noreferrer" className="shrink-0">
              <Image
                src={proofUrl}
                alt="Bukti transfer terunggah"
                width={96}
                height={96}
                unoptimized
                className="h-24 w-24 rounded-xl border border-[#BBF7D0] object-cover"
              />
            </a>
            <div className="min-w-0 flex-1 text-xs">
              <p className="font-bold text-[#15803D]">Bukti transfer sudah diterima sistem!</p>
              {proofNote && <p className="mt-1 text-[#434653]">Catatan: {proofNote}</p>}
              {submittedAt && (
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Diunggah: {new Date(submittedAt).toLocaleString("id-ID")}
                </p>
              )}
              <p className="mt-1.5 text-[11px] text-[#434653]">
                Admin akan segera memeriksa bukti ini dan mengaktifkan akun / token redeem kamu.
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmitProof} className="mt-4 space-y-3.5">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
              <span>Upload Screenshot Bukti Transfer (JPG/PNG, maks 3 MB)</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="input py-2 text-xs"
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-[#434653]">
              <span>Nama Pengirim / Catatan Transfer (opsional)</span>
              <input
                value={proofNote}
                onChange={(e) => setProofNote(e.target.value)}
                placeholder="Contoh: Transfer GoPay a.n. Budi"
                className="input text-xs"
              />
            </label>
          </div>

          {previewUrl && (
            <div className="flex items-center gap-3 rounded-xl border border-[#E5E7EB] bg-[#F8F9FC] p-3">
              <Image
                src={previewUrl}
                alt="Preview bukti transfer"
                width={64}
                height={64}
                unoptimized
                className="h-16 w-16 rounded-lg object-cover"
              />
              <div className="text-xs text-[#434653]">
                <p className="font-bold text-[#1B1C1C]">{selectedFile?.name}</p>
                <p className="text-[11px] text-[#64748B]">Siap diunggah ke server untuk verifikasi admin</p>
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-semibold text-[#DC2626]">
              {error}
            </p>
          )}
          {successMsg && (
            <p className="rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-semibold text-[#15803D]">
              {successMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={uploading || !selectedFile}
            className="pressable inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#1B2CC1] px-6 text-sm font-bold text-white hover:bg-[#16239E] disabled:cursor-not-allowed disabled:bg-[#CBD5E1]"
          >
            <Upload size={16} />
            <span>{uploading ? "Mengunggah Bukti..." : proofUrl ? "Kirim Ulang Bukti Transfer" : "Kirim Bukti Sudah Transfer"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
