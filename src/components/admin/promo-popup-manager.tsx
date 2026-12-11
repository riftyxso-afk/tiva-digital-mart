"use client";

import Image from "next/image";
import { useMemo, useRef, useState, useTransition } from "react";
import {
  Check,
  Eye,
  ImagePlus,
  Megaphone,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { PromoPopupCard } from "@/components/site/promo-popup";
import {
  deletePromoPopupAction,
  togglePromoPopupActiveAction,
  upsertPromoPopupAction,
} from "@/lib/actions/settings";
import { isValidImageUrl } from "@/lib/image";
import type { PromoPopup } from "@/types/store";

type PopupFormState = {
  id: string;
  title: string;
  highlight_text: string;
  body: string;
  image_url: string;
  cta_prefix: string;
  cta_label: string;
  cta_url: string;
  popup_type: "promo" | "announcement";
  display_mode: "card" | "poster";
  is_active: boolean;
  starts_at: string;
  ends_at: string;
};

const emptyForm: PopupFormState = {
  id: "",
  title: "",
  highlight_text: "",
  body: "",
  image_url: "",
  cta_prefix: "Informasi lengkapnya",
  cta_label: "Klik di Sini",
  cta_url: "/products",
  popup_type: "announcement",
  display_mode: "card",
  is_active: true,
  starts_at: "",
  ends_at: "",
};

function toDateTimeLocal(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function PromoPopupManager({
  initialPopups,
  compact = false,
}: {
  initialPopups: PromoPopup[];
  compact?: boolean;
}) {
  const [popups, setPopups] = useState<PromoPopup[]>(initialPopups);
  const [filterTab, setFilterTab] = useState<"all" | "active" | "draft">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [form, setForm] = useState<PopupFormState>(() =>
    initialPopups[0]
      ? {
          id: initialPopups[0].id,
          title: initialPopups[0].title,
          highlight_text: initialPopups[0].highlight_text ?? "",
          body: initialPopups[0].body ?? "",
          image_url: initialPopups[0].image_url ?? "",
          cta_prefix: initialPopups[0].cta_prefix ?? "Informasi lengkapnya",
          cta_label: initialPopups[0].cta_label ?? "",
          cta_url: initialPopups[0].cta_url ?? "",
          popup_type: initialPopups[0].popup_type ?? "promo",
          display_mode: initialPopups[0].display_mode ?? "card",
          is_active: initialPopups[0].is_active,
          starts_at: toDateTimeLocal(initialPopups[0].starts_at),
          ends_at: toDateTimeLocal(initialPopups[0].ends_at),
        }
      : emptyForm,
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [showFullPreview, setShowFullPreview] = useState(false);
  const [toast, setToast] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const effectivePreviewImage = removeImage
    ? null
    : localPreviewUrl || (isValidImageUrl(form.image_url) ? form.image_url : null);

  const activeCount = popups.filter((p) => p.is_active).length;
  const draftCount = popups.length - activeCount;
  const withImageCount = popups.filter((p) => isValidImageUrl(p.image_url)).length;

  const filteredPopups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return popups.filter((p) => {
      if (filterTab === "active" && !p.is_active) return false;
      if (filterTab === "draft" && p.is_active) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.highlight_text ?? "").toLowerCase().includes(q) ||
        (p.body ?? "").toLowerCase().includes(q)
      );
    });
  }, [popups, filterTab, searchQuery]);

  function notify(msg: string) {
    setErrorMsg("");
    setToast(msg);
    window.setTimeout(() => setToast(""), 2800);
  }

  function resetToNew() {
    setForm(emptyForm);
    setSelectedFile(null);
    setLocalPreviewUrl(null);
    setRemoveImage(false);
    setErrorMsg("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function loadForEdit(item: PromoPopup) {
    setForm({
      id: item.id,
      title: item.title,
      highlight_text: item.highlight_text ?? "",
      body: item.body ?? "",
      image_url: item.image_url ?? "",
      cta_prefix: item.cta_prefix ?? "Informasi lengkapnya",
      cta_label: item.cta_label ?? "",
      cta_url: item.cta_url ?? "",
      popup_type: item.popup_type ?? "promo",
      display_mode: item.display_mode ?? "card",
      is_active: item.is_active,
      starts_at: toDateTimeLocal(item.starts_at),
      ends_at: toDateTimeLocal(item.ends_at),
    });
    setSelectedFile(null);
    setLocalPreviewUrl(null);
    setRemoveImage(false);
    setErrorMsg("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function handleFilePicked(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrorMsg("File harus berupa gambar (JPG, PNG, WebP, atau GIF).");
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setErrorMsg("Ukuran gambar maksimal 3 MB.");
      return;
    }
    setErrorMsg("");
    setRemoveImage(false);
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLocalPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!form.title.trim()) {
      setErrorMsg("Judul pemberitahuan / promo wajib diisi.");
      return;
    }
    setErrorMsg("");

    startTransition(async () => {
      try {
        const fd = new FormData();
        if (form.id) fd.set("id", form.id);
        fd.set("title", form.title.trim());
        fd.set("highlight_text", form.highlight_text.trim());
        fd.set("body", form.body.trim());
        fd.set("cta_prefix", form.cta_prefix.trim());
        fd.set("cta_label", form.cta_label.trim());
        fd.set("cta_url", form.cta_url.trim());
        fd.set("popup_type", form.popup_type);
        fd.set("display_mode", form.display_mode);
        if (form.is_active) fd.set("is_active", "on");
        if (form.starts_at) fd.set("starts_at", new Date(form.starts_at).toISOString());
        if (form.ends_at) fd.set("ends_at", new Date(form.ends_at).toISOString());

        if (removeImage) {
          fd.set("remove_image", "on");
        } else if (selectedFile) {
          fd.set("image_file", selectedFile);
        } else if (form.image_url.trim()) {
          fd.set("image_url", form.image_url.trim());
        }

        const { popup: saved } = await upsertPromoPopupAction(fd);
        setPopups((prev) =>
          form.id ? prev.map((p) => (p.id === form.id ? saved : p)) : [saved, ...prev],
        );
        loadForEdit(saved);
        notify(
          saved.is_active
            ? `Popup "${saved.title}" disimpan & langsung aktif di Storefront.`
            : `Popup "${saved.title}" tersimpan sebagai draft.`,
        );
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Gagal menyimpan popup.");
      }
    });
  }

  function handleToggleActive(item: PromoPopup) {
    startTransition(async () => {
      try {
        const { popup: updated } = await togglePromoPopupActiveAction(item.id, !item.is_active);
        setPopups((prev) => prev.map((p) => (p.id === item.id ? updated : p)));
        if (form.id === item.id) {
          setForm((prev) => ({ ...prev, is_active: updated.is_active }));
        }
        notify(
          updated.is_active ? `Popup "${updated.title}" diaktifkan.` : `Popup "${updated.title}" dinonaktifkan.`,
        );
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Gagal mengubah status popup.");
      }
    });
  }

  function handleDelete(item: PromoPopup) {
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("id", item.id);
        await deletePromoPopupAction(fd);
        setPopups((prev) => prev.filter((p) => p.id !== item.id));
        if (form.id === item.id) resetToNew();
        notify(`Popup "${item.title}" berhasil dihapus.`);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Gagal menghapus popup.");
      }
    });
  }

  return (
    <div className="space-y-5">
      {/* Tiva CRM Page Header (matches 01–05 Overview/CRM/Orders/Products/Promos) */}
      {!compact && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-[28px]">
                Popup Pemberitahuan &amp; Promo
              </h1>
              <p className="mt-1 text-sm text-[#71717A]">
                Kelola banner popup pengumuman atau promo storefront, upload gambar poster, dan atur jadwal tayang.
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-2.5">
              <button
                type="button"
                onClick={() => setShowFullPreview(true)}
                className="pressable inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E8EBF1] bg-white px-4 text-xs font-bold text-[#18181B] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1] sm:flex-none"
              >
                <Eye size={14} />
                <span>Preview Storefront</span>
              </button>
              <button
                type="button"
                onClick={resetToNew}
                className="pressable inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1B2CC1] px-5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(27,44,193,0.24)] hover:bg-[#142094] sm:flex-none"
              >
                <Plus size={14} />
                <span>Buat Popup Baru</span>
              </button>
            </div>
          </div>

          {/* 4 KPI Strip (2x2 compact grid on mobile, 4-col on xl) */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <div className="rounded-[22px] bg-gradient-to-br from-[#1B2CC1] to-[#3B5BFF] p-5 text-white shadow-[0_10px_28px_rgba(27,44,193,0.2)]">
              <p className="text-xs font-semibold text-white/80">Total Popup</p>
              <p className="mt-2 text-3xl font-extrabold tabular-nums">{popups.length}</p>
              <p className="mt-1 text-[11px] font-medium text-white/75">Tersimpan di Neon Postgres</p>
            </div>
            <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
              <p className="text-xs font-semibold text-[#71717A]">Tayang Aktif</p>
              <div className="mt-2 flex items-baseline justify-between">
                <p className="text-3xl font-extrabold text-[#18181B] tabular-nums">{activeCount}</p>
                <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-bold text-[#15803D]">
                  Live
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#71717A]">Muncul di halaman depan toko</p>
            </div>
            <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
              <p className="text-xs font-semibold text-[#71717A]">Draft / Nonaktif</p>
              <p className="mt-2 text-3xl font-extrabold text-[#18181B] tabular-nums">{draftCount}</p>
              <p className="mt-1 text-[11px] text-[#71717A]">Siap diaktifkan kapan saja</p>
            </div>
            <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
              <p className="text-xs font-semibold text-[#71717A]">Dengan Gambar Upload</p>
              <p className="mt-2 text-3xl font-extrabold text-[#18181B] tabular-nums">{withImageCount}</p>
              <p className="mt-1 text-[11px] text-[#71717A]">Poster &amp; ilustrasi custom</p>
            </div>
          </div>
        </>
      )}

      {toast && (
        <div className="tdm-slide-in flex items-center gap-2 rounded-2xl border border-[#BBF7D0] bg-[#ECFDF5] px-4 py-2.5 text-xs font-bold text-[#15803D]">
          <Check size={15} />
          <span>{toast}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-bold text-[#DC2626]">
          {errorMsg}
        </div>
      )}

      {/* Tiva CRM 2-Column Workspace (Exact same pattern as Orders / CRM / Promos) */}
      <div className="grid gap-4 xl:grid-cols-[1fr_520px]">
        {/* Left Card: Daftar Popup & Filter Bar (matching Promos / Orders table card) */}
        <div className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-[#18181B]">Daftar Popup Pemberitahuan &amp; Promo</h2>
              <p className="text-xs text-[#71717A]">
                Pilih popup untuk edit konten &amp; gambar, atau aktifkan langsung ke storefront
              </p>
            </div>
            <button
              type="button"
              onClick={resetToNew}
              className="pressable inline-flex h-9 items-center gap-1 rounded-full bg-[#1B2CC1] px-3.5 text-xs font-bold text-white hover:bg-[#142094]"
            >
              <Plus size={13} />
              <span>Popup Baru</span>
            </button>
          </div>

          {/* Filter Pills + Search Bar (matching CRM & Orders) */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: "all", label: `Semua (${popups.length})` },
                  { id: "active", label: `Aktif (${activeCount})` },
                  { id: "draft", label: `Draft (${draftCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`pressable rounded-full px-3.5 py-1.5 text-[11px] font-bold transition-colors ${
                    filterTab === tab.id
                      ? "bg-[#18181B] text-white"
                      : "bg-[#F4F5F8] text-[#71717A] hover:text-[#18181B]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex h-9 w-full items-center gap-2 rounded-full border border-[#E8EBF1] bg-[#F7F8FB] px-3 sm:w-auto">
              <Search size={13} className="shrink-0 text-[#94A3B8]" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul popup..."
                className="w-full bg-transparent text-xs text-[#18181B] outline-none placeholder:text-[#94A3B8] sm:w-44"
              />
            </div>
          </div>

          {/* Popup Rows */}
          <div className="mt-4 space-y-2.5">
            {filteredPopups.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#E8EBF1] bg-[#F7F8FB] p-8 text-center text-xs text-[#71717A]">
                Belum ada popup di filter ini. Klik <strong>+ Popup Baru</strong> atau isi editor di sebelah kanan.
              </div>
            ) : (
              filteredPopups.map((item) => {
                const selected = form.id === item.id;
                return (
                  <div
                    key={item.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors ${
                      selected
                        ? "border-[#1B2CC1]/40 bg-[#F5F7FF]"
                        : "border-[#E8EBF1] bg-[#F7F8FB] hover:border-[#D5DDFB]"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E8EBF1] bg-white">
                        {isValidImageUrl(item.image_url) ? (
                          <Image
                            src={item.image_url as string}
                            alt={item.title}
                            width={48}
                            height={48}
                            unoptimized
                            className="h-full w-full object-cover"
                          />
                        ) : item.popup_type === "announcement" ? (
                          <Megaphone size={17} className="text-[#1B2CC1]" />
                        ) : (
                          <Sparkles size={17} className="text-[#1B2CC1]" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-xs font-extrabold text-[#18181B]">{item.title}</span>
                          <span className="rounded-full bg-[#EEF1FD] px-2 py-0.5 text-[10px] font-bold text-[#1B2CC1]">
                            {item.popup_type === "announcement" ? "Pemberitahuan" : "Promo"}
                          </span>
                          <span className="rounded-full bg-[#F0F2F7] px-2 py-0.5 text-[10px] font-semibold text-[#52525B]">
                            {item.display_mode === "poster" ? "Full Poster" : "Kartu Biru"}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[#71717A]">
                          {item.highlight_text ? `${item.highlight_text} · ` : ""}
                          {item.body || (item.image_url ? "Gambar poster terpasang" : "Tanpa deskripsi")}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggleActive(item)}
                        className={`pressable rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          item.is_active
                            ? "bg-[#ECFDF5] text-[#15803D] hover:bg-[#DCFCE7]"
                            : "bg-[#F0F2F7] text-[#71717A] hover:bg-[#E4E7EF]"
                        }`}
                      >
                        {item.is_active ? "● Aktif" : "Draft"}
                      </button>
                      <button
                        type="button"
                        onClick={() => loadForEdit(item)}
                        className="pressable h-8 rounded-full border border-[#E8EBF1] bg-white px-3 text-[11px] font-bold text-[#18181B] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        aria-label={`Hapus ${item.title}`}
                        onClick={() => handleDelete(item)}
                        className="pressable flex h-8 w-8 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Card: Inspector & Upload Gambar Popup (Exact Tiva CRM Inspector Card style) */}
        <form
          onSubmit={handleSubmit}
          className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-[#18181B]">
                {form.id ? "Edit Popup & Gambar" : "Buat Popup Baru"}
              </h2>
              <p className="text-xs text-[#71717A]">Upload gambar poster &amp; atur pesan popup storefront</p>
            </div>
            <button
              type="button"
              onClick={() => setShowFullPreview(true)}
              className="pressable inline-flex h-8 items-center gap-1 rounded-full border border-[#E8EBF1] bg-[#F7F8FB] px-3 text-[11px] font-bold text-[#1B2CC1] hover:bg-[#EEF1FD]"
            >
              <Eye size={12} />
              <span>Preview</span>
            </button>
          </div>

          {/* Inset Section 1: Upload Gambar Poster */}
          <div className="mt-4 space-y-2.5 rounded-2xl border border-[#E8EBF1] bg-[#F7F8FB] p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-[#1B2CC1]">Upload Gambar Popup (JPG / PNG / WebP)</p>
              {effectivePreviewImage && (
                <button
                  type="button"
                  onClick={() => {
                    setRemoveImage(true);
                    setSelectedFile(null);
                    setLocalPreviewUrl(null);
                    setForm((f) => ({ ...f, image_url: "" }));
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  className="text-[11px] font-bold text-[#DC2626] hover:underline"
                >
                  Hapus Gambar
                </button>
              )}
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleFilePicked(e.dataTransfer.files?.[0] ?? null);
              }}
              className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-[#1B2CC1]/40 bg-white p-3"
            >
              {effectivePreviewImage ? (
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#E8EBF1] bg-[#F7F8FB]">
                  <Image
                    src={effectivePreviewImage}
                    alt="Preview upload"
                    width={56}
                    height={56}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EEF1FD] text-[#1B2CC1]">
                  <UploadCloud size={20} />
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-[#18181B]">
                  {selectedFile
                    ? selectedFile.name
                    : effectivePreviewImage
                      ? "Gambar terpasang"
                      : "Pilih / drag gambar poster"}
                </p>
                <p className="text-[10.5px] text-[#71717A]">Max 3 MB · Disimpan ke Neon Postgres</p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => handleFilePicked(e.target.files?.[0] ?? null)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="pressable inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#1B2CC1] px-3 text-[11px] font-bold text-white hover:bg-[#142094]"
              >
                <ImagePlus size={12} />
                <span>Upload</span>
              </button>
            </div>

            <input
              value={form.image_url.startsWith("data:image/") ? "" : form.image_url}
              onChange={(e) => {
                setRemoveImage(false);
                setSelectedFile(null);
                setLocalPreviewUrl(null);
                setForm((f) => ({ ...f, image_url: e.target.value }));
              }}
              placeholder="Atau tempel Image URL (https://...)"
              className="input h-9 bg-white font-mono text-[11px]"
            />
          </div>

          {/* Inset Section 2: Konten & Gaya */}
          <div className="mt-3 space-y-3 rounded-2xl border border-[#E8EBF1] bg-[#F7F8FB] p-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex rounded-full border border-[#E8EBF1] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, popup_type: "announcement" }))}
                  className={`flex-1 rounded-full py-1.5 text-[11px] font-bold ${
                    form.popup_type === "announcement" ? "bg-[#18181B] text-white" : "text-[#71717A]"
                  }`}
                >
                  Pemberitahuan
                </button>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, popup_type: "promo" }))}
                  className={`flex-1 rounded-full py-1.5 text-[11px] font-bold ${
                    form.popup_type === "promo" ? "bg-[#18181B] text-white" : "text-[#71717A]"
                  }`}
                >
                  Promo
                </button>
              </div>

              <div className="flex rounded-full border border-[#E8EBF1] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, display_mode: "card" }))}
                  className={`flex-1 rounded-full py-1.5 text-[11px] font-bold ${
                    form.display_mode === "card" ? "bg-[#1B2CC1] text-white" : "text-[#71717A]"
                  }`}
                >
                  Kartu Biru
                </button>
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, display_mode: "poster" }))}
                  className={`flex-1 rounded-full py-1.5 text-[11px] font-bold ${
                    form.display_mode === "poster" ? "bg-[#1B2CC1] text-white" : "text-[#71717A]"
                  }`}
                >
                  Full Poster
                </button>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Judul Utama *</span>
                <input
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Demi pelayanan yang lebih baik"
                  className="input h-9 bg-white text-xs"
                  required
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Highlight / Tanggal</span>
                <input
                  value={form.highlight_text}
                  onChange={(e) => setForm((f) => ({ ...f, highlight_text: e.target.value }))}
                  placeholder="25 Mei - 1 Juni"
                  className="input h-9 bg-white text-xs font-bold text-[#1B2CC1]"
                />
              </label>
            </div>

            <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
              <span>Pesan Singkat</span>
              <textarea
                value={form.body}
                onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
                placeholder="ada pemeliharaan sistem / promo spesial hari ini"
                className="input min-h-16 bg-white text-xs"
              />
            </label>

            <div className="grid gap-2 sm:grid-cols-3">
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Teks Kiri CTA</span>
                <input
                  value={form.cta_prefix}
                  onChange={(e) => setForm((f) => ({ ...f, cta_prefix: e.target.value }))}
                  placeholder="Informasi lengkapnya"
                  className="input h-9 bg-white text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Tombol CTA</span>
                <input
                  value={form.cta_label}
                  onChange={(e) => setForm((f) => ({ ...f, cta_label: e.target.value }))}
                  placeholder="Klik di Sini"
                  className="input h-9 bg-white text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Link CTA</span>
                <input
                  value={form.cta_url}
                  onChange={(e) => setForm((f) => ({ ...f, cta_url: e.target.value }))}
                  placeholder="/products"
                  className="input h-9 bg-white font-mono text-xs"
                />
              </label>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Mulai Tayang</span>
                <input
                  type="datetime-local"
                  value={form.starts_at}
                  onChange={(e) => setForm((f) => ({ ...f, starts_at: e.target.value }))}
                  className="input h-9 bg-white text-[11px]"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
                <span>Berakhir</span>
                <input
                  type="datetime-local"
                  value={form.ends_at}
                  onChange={(e) => setForm((f) => ({ ...f, ends_at: e.target.value }))}
                  className="input h-9 bg-white text-[11px]"
                />
              </label>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#18181B]">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                className="h-4 w-4 accent-[#16A34A]"
              />
              <span>Aktifkan di Storefront</span>
            </label>

            <button
              type="submit"
              disabled={isPending}
              className="pressable h-11 w-full rounded-full bg-[#1B2CC1] px-5 text-xs font-bold text-white shadow-[0_6px_18px_rgba(27,44,193,0.22)] hover:bg-[#142094] disabled:opacity-60 sm:h-10 sm:w-auto"
            >
              {isPending ? "Menyimpan..." : form.id ? "Simpan Perubahan" : "Simpan & Publikasikan"}
            </button>
          </div>
        </form>
      </div>

      {/* Fullscreen Storefront Popup Preview Modal */}
      {showFullPreview && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setShowFullPreview(false)}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0F172A]/75 p-4 py-6 backdrop-blur-[3px]"
        >
          <div onClick={(e) => e.stopPropagation()} className="tdm-pop my-auto flex w-full max-w-[390px] flex-col items-center gap-3.5">
            <PromoPopupCard
              isPreview
              onClose={() => setShowFullPreview(false)}
              popup={{
                title: form.title || "Demi pelayanan yang lebih baik",
                highlight_text: form.highlight_text || (form.title ? null : "25 Mei - 1 Juni"),
                body: form.body || (form.title ? null : "ada pemeliharaan sistem & promo spesial"),
                image_url: effectivePreviewImage,
                cta_prefix: form.cta_prefix,
                cta_label: form.cta_label || "Klik di Sini",
                cta_url: form.cta_url,
                popup_type: form.popup_type,
                display_mode: form.display_mode,
              }}
            />
            <button
              type="button"
              onClick={() => setShowFullPreview(false)}
              className="pressable inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-[#0F172A]/85 px-5 text-xs font-bold text-white"
            >
              <X size={15} />
              <span>Tutup Preview</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
