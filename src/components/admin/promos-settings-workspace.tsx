"use client";

import { useState, useTransition } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import { PromoPopupManager } from "@/components/admin/promo-popup-manager";
import {
  deletePromoCodeAction,
  updateIntegrationSecretsAction,
  updateShareProofStatusAction,
  updateSiteSettingsAction,
  upsertPromoCodeAction,
} from "@/lib/actions/settings";
import { formatRupiah } from "@/lib/format";
import type { PromoCode, PromoPopup, ShareProof, SiteSettings } from "@/types/store";

export function PromosSettingsWorkspace({
  initialCodes,
  initialProofs,
  initialPopups,
  initialSettings,
}: {
  initialCodes: PromoCode[];
  initialProofs: ShareProof[];
  initialPopups: PromoPopup[];
  initialSettings: SiteSettings;
}) {
  const [codes, setCodes] = useState<PromoCode[]>(initialCodes);
  const [proofs, setProofs] = useState<ShareProof[]>(initialProofs);
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [promoForm, setPromoForm] = useState({
    id: "",
    code: "",
    discount_type: "percent" as "percent" | "fixed",
    discount_value: "20",
    description: "",
    requires_share_proof: false,
    is_active: true,
  });
  const [toast, setToast] = useState("");
  const [isPending, startTransition] = useTransition();

  const pendingProofs = proofs.filter((p) => p.status === "pending").length;

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(""), 2500);
  }

  function openNewPromo() {
    setPromoForm({
      id: "",
      code: "",
      discount_type: "percent",
      discount_value: "20",
      description: "",
      requires_share_proof: false,
      is_active: true,
    });
    setShowPromoModal(true);
  }

  function openEditPromo(p: PromoCode) {
    setPromoForm({
      id: p.id,
      code: p.code,
      discount_type: p.discount_type,
      discount_value: String(p.discount_value),
      description: p.description ?? "",
      requires_share_proof: p.requires_share_proof,
      is_active: p.is_active,
    });
    setShowPromoModal(true);
  }

  function handleSavePromo(event: React.FormEvent) {
    event.preventDefault();
    const upper = promoForm.code.trim().toUpperCase();
    if (!upper) return;

    startTransition(async () => {
      try {
        const fd = new FormData();
        if (promoForm.id) fd.set("id", promoForm.id);
        fd.set("code", upper);
        fd.set("discount_type", promoForm.discount_type);
        fd.set("discount_value", promoForm.discount_value);
        fd.set("description", promoForm.description);
        if (promoForm.requires_share_proof) fd.set("requires_share_proof", "on");
        if (promoForm.is_active) fd.set("is_active", "on");
        const { promo: saved } = await upsertPromoCodeAction(fd);

        setCodes((prev) =>
          promoForm.id ? prev.map((c) => (c.id === promoForm.id ? saved : c)) : [saved, ...prev],
        );
        setShowPromoModal(false);
        notify(`Kode promo ${saved.code} berhasil disimpan ke database.`);
      } catch (error) {
        notify(error instanceof Error ? error.message : "Gagal menyimpan kode promo.");
      }
    });
  }

  function handleDeletePromo(id: string) {
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("id", id);
        await deletePromoCodeAction(fd);
        setCodes((prev) => prev.filter((c) => c.id !== id));
        notify("Kode promo dihapus.");
      } catch (error) {
        notify(error instanceof Error ? error.message : "Gagal menghapus kode promo.");
      }
    });
  }

  function handleModerateProof(id: string, status: "approved" | "rejected") {
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("id", id);
        fd.set("status", status);
        await updateShareProofStatusAction(fd);
        setProofs((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
        notify(status === "approved" ? "Share proof disetujui." : "Share proof ditolak.");
      } catch (error) {
        notify(error instanceof Error ? error.message : "Gagal memperbarui share proof.");
      }
    });
  }

  function handleSaveSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    startTransition(async () => {
      try {
        await updateSiteSettingsAction(fd);
        notify("Seluruh pengaturan toko & metode pembayaran (QRIS, GoPay, ShopeePay, DANA, OVO, Bank) disimpan.");
      } catch (error) {
        notify(error instanceof Error ? error.message : "Gagal menyimpan pengaturan.");
      }
    });
  }

  function handleSaveIntegrations(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      try {
        await updateIntegrationSecretsAction(fd);
        form.reset();
        notify("Konfigurasi API (Gemini, Supplier PRS, KQRIS) tersimpan aman di database.");
      } catch (error) {
        notify(error instanceof Error ? error.message : "Gagal menyimpan API key.");
      }
    });
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-[28px]">
            Promo, Proof &amp; Pengaturan
          </h1>
          <p className="mt-1 text-sm text-[#71717A]">
            Kelola kode diskon, moderasi bukti share pembeli, popup storefront ({initialPopups.length}), dan rekening
            pembayaran.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewPromo}
          className="pressable inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1B2CC1] px-5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(27,44,193,0.24)] hover:bg-[#142094]"
        >
          <Plus size={14} />
          <span>Buat Promo Baru</span>
        </button>
      </div>

      {toast && (
        <div className="tdm-slide-in flex items-center gap-2 rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-bold text-[#15803D]">
          <Check size={15} />
          <span>{toast}</span>
        </div>
      )}

      {/* Top 2-Column Marketing Row */}
      <div className="grid gap-4 xl:grid-cols-[1fr_520px]">
        {/* Left: Promo Codes CRUD */}
        <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#18181B]">Kode Promo &amp; Kupon</h2>
              <p className="text-xs text-[#71717A]">Atur kupon diskon persen atau potongan nominal Rupiah</p>
            </div>
            <button
              type="button"
              onClick={openNewPromo}
              className="pressable inline-flex h-9 items-center gap-1 rounded-full bg-[#1B2CC1] px-3.5 text-xs font-bold text-white hover:bg-[#142094]"
            >
              <Plus size={13} />
              <span>Kode Promo</span>
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {codes.map((promo) => (
              <div
                key={promo.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8EBF1] bg-[#F7F8FB] px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-extrabold text-[#1B2CC1]">{promo.code}</span>
                    <span className="rounded-full bg-[#EEF1FD] px-2.5 py-0.5 text-[10px] font-bold text-[#1B2CC1]">
                      {promo.discount_type === "percent"
                        ? `${promo.discount_value}% OFF`
                        : formatRupiah(promo.discount_value)}
                    </span>
                    <span className="rounded-full bg-[#F0F2F7] px-2 py-0.5 text-[10px] font-semibold text-[#3F3F46]">
                      {promo.requires_share_proof ? "Wajib Proof" : "Tanpa Proof"}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-[#71717A]">{promo.description || "Tanpa deskripsi"}</p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      promo.is_active ? "bg-[#ECFDF5] text-[#15803D]" : "bg-[#F0F2F7] text-[#71717A]"
                    }`}
                  >
                    {promo.is_active ? "Aktif" : "Draft"}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditPromo(promo)}
                    className="pressable h-8 rounded-full border border-[#E8EBF1] bg-white px-3 text-[11px] font-bold text-[#18181B] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus ${promo.code}`}
                    onClick={() => handleDeletePromo(promo.id)}
                    className="pressable flex h-8 w-8 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Share Proof Moderation Queue */}
        <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#18181B]">Moderasi Share Proof</h2>
              <p className="text-xs text-[#71717A]">Verifikasi bukti share promo 50% pembeli</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFFBEB] px-3 py-1 text-[11px] font-bold text-[#B45309]">
              <span className="h-2 w-2 rounded-full bg-[#D97706]" />
              {pendingProofs} Menunggu
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {proofs.map((proof) => (
              <div
                key={proof.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[#E8EBF1] bg-[#F7F8FB] px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#18181B]">{proof.customer_phone ?? "Customer"}</span>
                    <span className="rounded-full bg-[#EEF1FD] px-2 py-0.5 font-mono text-[10px] font-bold text-[#1B2CC1]">
                      {proof.promo_code}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[10px] text-[#71717A]">
                    {proof.proof_text || proof.customer_email || "Bukti gambar terlampir"}
                  </p>
                </div>

                {proof.status === "pending" ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleModerateProof(proof.id, "approved")}
                      className="pressable h-8 rounded-full bg-[#16A34A] px-3.5 text-[11px] font-bold text-white hover:bg-[#15803D]"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleModerateProof(proof.id, "rejected")}
                      className="pressable h-8 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3 text-[11px] font-bold text-[#B91C1C] hover:bg-[#DC2626] hover:text-white"
                    >
                      Reject
                    </button>
                  </div>
                ) : (
                  <span
                    className={`rounded-full px-3 py-1 text-[10px] font-bold capitalize ${
                      proof.status === "approved"
                        ? "bg-[#ECFDF5] text-[#15803D]"
                        : "bg-[#FEF2F2] text-[#B91C1C]"
                    }`}
                  >
                    ● {proof.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Storefront Announcement & Promo Popup Manager (with Image Upload) */}
      <PromoPopupManager initialPopups={initialPopups} compact />

      {/* Bottom Full-Width Store & Payment Settings Card */}
      <form
        onSubmit={handleSaveSettings}
        encType="multipart/form-data"
        className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#18181B]">
              Pengaturan Identitas Toko, QRIS &amp; Transfer Nomor (GoPay / ShopeePay / DANA / OVO / Bank)
            </h2>
            <p className="text-xs text-[#71717A]">
              Sinkron otomatis ke Header, Footer, CS AI Gemini, dan Halaman Instruksi Pembayaran &amp; Upload Bukti TF
            </p>
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="pressable h-10 rounded-full bg-[#1B2CC1] px-5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(27,44,193,0.22)] hover:bg-[#142094] disabled:opacity-60"
          >
            {isPending ? "Menyimpan..." : "Simpan Semua Pengaturan"}
          </button>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-[#E8EBF1] bg-[#F7F8FB] p-4">
            <p className="text-xs font-bold text-[#1B2CC1]">Identitas Toko &amp; QRIS</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Nama Brand</span>
                <input
                  name="brand_text"
                  value={settings.brandText}
                  onChange={(e) => setSettings((s) => ({ ...s, brandText: e.target.value }))}
                  className="input h-10 bg-white text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Admin WhatsApp</span>
                <input
                  name="admin_whatsapp"
                  value={settings.adminWhatsApp}
                  onChange={(e) => setSettings((s) => ({ ...s, adminWhatsApp: e.target.value }))}
                  className="input h-10 bg-white font-mono text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Site URL</span>
                <input
                  name="site_url"
                  value={settings.siteUrl}
                  onChange={(e) => setSettings((s) => ({ ...s, siteUrl: e.target.value }))}
                  className="input h-10 bg-white font-mono text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Logo URL</span>
                <input
                  name="logo_url"
                  value={settings.logoUrl}
                  onChange={(e) => setSettings((s) => ({ ...s, logoUrl: e.target.value }))}
                  placeholder="/images/crestt-logo.png"
                  className="input h-10 bg-white font-mono text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>QRIS Image URL</span>
                <input
                  name="qris_image_url"
                  value={settings.qrisImageUrl}
                  onChange={(e) => setSettings((s) => ({ ...s, qrisImageUrl: e.target.value }))}
                  placeholder="https://... atau upload file di sebelah"
                  className="input h-10 bg-white font-mono text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Upload Gambar QRIS (JPG/PNG)</span>
                <input name="qris_image_file" type="file" accept="image/*" className="input h-10 bg-white py-2 text-[11px]" />
              </label>
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#E8EBF1] bg-[#F7F8FB] p-4">
            <p className="text-xs font-bold text-[#1B2CC1]">Transfer Bank &amp; E-Wallet (Nomor Tujuan)</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>GoPay — Nomor HP</span>
                <input
                  name="gopay_number"
                  value={settings.gopayNumber}
                  onChange={(e) => setSettings((s) => ({ ...s, gopayNumber: e.target.value }))}
                  placeholder="08xxxxxxxxxx"
                  className="input h-10 bg-white font-mono text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>GoPay — Atas Nama</span>
                <input
                  name="gopay_name"
                  value={settings.gopayName}
                  onChange={(e) => setSettings((s) => ({ ...s, gopayName: e.target.value }))}
                  placeholder="Nama akun GoPay"
                  className="input h-10 bg-white text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>ShopeePay — Nomor HP</span>
                <input
                  name="shopeepay_number"
                  value={settings.shopeepayNumber}
                  onChange={(e) => setSettings((s) => ({ ...s, shopeepayNumber: e.target.value }))}
                  placeholder="08xxxxxxxxxx"
                  className="input h-10 bg-white font-mono text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>ShopeePay — Atas Nama</span>
                <input
                  name="shopeepay_name"
                  value={settings.shopeepayName}
                  onChange={(e) => setSettings((s) => ({ ...s, shopeepayName: e.target.value }))}
                  placeholder="Nama akun ShopeePay"
                  className="input h-10 bg-white text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>DANA — Nomor HP</span>
                <input
                  name="dana_number"
                  value={settings.danaNumber}
                  onChange={(e) => setSettings((s) => ({ ...s, danaNumber: e.target.value }))}
                  placeholder="08xxxxxxxxxx"
                  className="input h-10 bg-white font-mono text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>DANA — Atas Nama</span>
                <input
                  name="dana_name"
                  value={settings.danaName}
                  onChange={(e) => setSettings((s) => ({ ...s, danaName: e.target.value }))}
                  placeholder="Nama akun DANA"
                  className="input h-10 bg-white text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>OVO — Nomor HP</span>
                <input
                  name="ovo_number"
                  value={settings.ovoNumber}
                  onChange={(e) => setSettings((s) => ({ ...s, ovoNumber: e.target.value }))}
                  placeholder="08xxxxxxxxxx"
                  className="input h-10 bg-white font-mono text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>OVO — Atas Nama</span>
                <input
                  name="ovo_name"
                  value={settings.ovoName}
                  onChange={(e) => setSettings((s) => ({ ...s, ovoName: e.target.value }))}
                  placeholder="Nama akun OVO"
                  className="input h-10 bg-white text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Nama Bank</span>
                <input
                  name="bank_name"
                  value={settings.bankName}
                  onChange={(e) => setSettings((s) => ({ ...s, bankName: e.target.value }))}
                  placeholder="BCA / Mandiri / SeaBank"
                  className="input h-10 bg-white text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>No Rekening &amp; Atas Nama</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    name="account_number"
                    value={settings.accountNumber}
                    onChange={(e) => setSettings((s) => ({ ...s, accountNumber: e.target.value }))}
                    placeholder="No Rekening"
                    className="input h-10 bg-white font-mono text-xs"
                  />
                  <input
                    name="account_name"
                    value={settings.accountName}
                    onChange={(e) => setSettings((s) => ({ ...s, accountName: e.target.value }))}
                    placeholder="Atas Nama"
                    className="input h-10 bg-white text-xs"
                  />
                </div>
              </label>
              <input type="hidden" name="ewallet_name" value={settings.ewalletName} />
              <input type="hidden" name="ewallet_number" value={settings.ewalletNumber} />
            </div>
          </div>
        </div>
      </form>

      {/* Gemini AI & Supplier PRS API Credentials Card */}
      <form
        onSubmit={handleSaveIntegrations}
        className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#18181B]">
              Koneksi API: Google Gemini AI (CS AI), Supplier PRS Digital &amp; QRIS Otomatis (KQRIS)
            </h2>
            <p className="text-xs text-[#71717A]">
              Isi API Key di sini atau lewat environment Vercel (<code className="font-mono">GEMINI_API_KEY</code> &amp;{" "}
              <code className="font-mono">REZEKI_API_KEY</code>). Key tidak pernah dikirim balik ke browser.
            </p>
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="pressable h-10 rounded-full bg-[#18181B] px-5 text-xs font-bold text-white hover:bg-[#27272A] disabled:opacity-60"
          >
            Simpan Kredensial API
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
            <span>Google Gemini API Key</span>
            <input
              name="gemini_api_key"
              type="password"
              autoComplete="off"
              placeholder="AIzaSy... (kosongkan jika tetap)"
              className="input h-10 bg-[#F7F8FB] font-mono text-xs"
            />
          </label>
          <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
            <span>Model Gemini</span>
            <input
              name="gemini_model"
              defaultValue="gemini-2.5-flash"
              placeholder="gemini-2.5-flash"
              className="input h-10 bg-[#F7F8FB] font-mono text-xs"
            />
          </label>
          <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
            <span>Supplier PRS API Key (X-API-Key)</span>
            <input
              name="supplier_api_key"
              type="password"
              autoComplete="off"
              placeholder="sk_live_... (kosongkan jika tetap)"
              className="input h-10 bg-[#F7F8FB] font-mono text-xs"
            />
          </label>
          <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
            <span>Supplier Base URL</span>
            <input
              name="supplier_base_url"
              defaultValue="https://api.prastyaaneki.biz.id"
              placeholder="https://api.prastyaaneki.biz.id"
              className="input h-10 bg-[#F7F8FB] font-mono text-xs"
            />
          </label>
        </div>

        <div className="mt-4 border-t border-[#EEF0F4] pt-4">
          <p className="text-xs font-bold text-[#18181B]">QRIS Otomatis — Karuhun QRIS (kqris.web.id)</p>
          <p className="mt-0.5 text-[11px] leading-5 text-[#71717A]">
            API key dari bot Telegram @karuhunqris_bot. Atur URL webhook default di CMS KQRIS ke{" "}
            <code className="font-mono">/api/kqris/webhook</code> pada domain toko, lalu salin webhook secret (
            <code className="font-mono">whsec_...</code>) ke sini. Bisa juga lewat env{" "}
            <code className="font-mono">KQRIS_API_KEY</code>, <code className="font-mono">KQRIS_WEBHOOK_SECRET</code>,{" "}
            <code className="font-mono">KQRIS_PROVIDER</code>. Kosongkan field yang tidak ingin diubah.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
              <span>KQRIS API Key</span>
              <input
                name="kqris_api_key"
                type="password"
                autoComplete="off"
                placeholder="(kosongkan jika tetap)"
                className="input h-10 bg-[#F7F8FB] font-mono text-xs"
              />
            </label>
            <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
              <span>Webhook Secret</span>
              <input
                name="kqris_webhook_secret"
                type="password"
                autoComplete="off"
                placeholder="whsec_... (kosongkan jika tetap)"
                className="input h-10 bg-[#F7F8FB] font-mono text-xs"
              />
            </label>
            <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
              <span>Akun provider (opsional)</span>
              <input
                name="kqris_provider"
                autoComplete="off"
                placeholder="gopay:default (kosong = akun aktif)"
                className="input h-10 bg-[#F7F8FB] font-mono text-xs"
              />
            </label>
          </div>
        </div>
      </form>

      {/* Create / Edit Promo Modal */}
      {showPromoModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
        >
          <form
            onSubmit={handleSavePromo}
            className="tdm-pop w-full max-w-md rounded-[26px] border border-[#E8EBF1] bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#18181B]">
                {promoForm.id ? "Edit Kode Promo" : "Buat Kode Promo Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setShowPromoModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F4F5F8] text-[#71717A]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <label className="grid gap-1 text-xs font-bold text-[#3F3F46]">
                <span>Kode Promo</span>
                <input
                  required
                  value={promoForm.code}
                  onChange={(e) => setPromoForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="SHARECRESTT50"
                  className="input font-mono uppercase"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-1 text-xs font-bold text-[#3F3F46]">
                  <span>Tipe Diskon</span>
                  <select
                    value={promoForm.discount_type}
                    onChange={(e) =>
                      setPromoForm((f) => ({ ...f, discount_type: e.target.value as "percent" | "fixed" }))
                    }
                    className="input"
                  >
                    <option value="percent">Persen (%)</option>
                    <option value="fixed">Fixed Rupiah</option>
                  </select>
                </label>
                <label className="grid gap-1 text-xs font-bold text-[#3F3F46]">
                  <span>Nilai Diskon</span>
                  <input
                    required
                    type="number"
                    value={promoForm.discount_value}
                    onChange={(e) => setPromoForm((f) => ({ ...f, discount_value: e.target.value }))}
                    className="input font-mono"
                  />
                </label>
              </div>

              <label className="grid gap-1 text-xs font-bold text-[#3F3F46]">
                <span>Deskripsi</span>
                <input
                  value={promoForm.description}
                  onChange={(e) => setPromoForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Keterangan singkat promo..."
                  className="input"
                />
              </label>

              <div className="flex flex-wrap gap-4 pt-1 text-xs font-semibold text-[#18181B]">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={promoForm.requires_share_proof}
                    onChange={(e) => setPromoForm((f) => ({ ...f, requires_share_proof: e.target.checked }))}
                    className="h-4 w-4 accent-[#1B2CC1]"
                  />
                  <span>Wajib proof share</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={promoForm.is_active}
                    onChange={(e) => setPromoForm((f) => ({ ...f, is_active: e.target.checked }))}
                    className="h-4 w-4 accent-[#1B2CC1]"
                  />
                  <span>Promo aktif</span>
                </label>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPromoModal(false)}
                className="pressable h-10 rounded-full border border-[#E8EBF1] bg-white px-5 text-xs font-bold text-[#3F3F46]"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="pressable h-10 rounded-full bg-[#1B2CC1] px-6 text-xs font-bold text-white"
              >
                Simpan Promo
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
