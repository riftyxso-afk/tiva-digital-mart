"use client";

import { useEffect, useState, useTransition } from "react";
import { Check, FileText, KeyRound, Plus, Trash2, Upload, X } from "lucide-react";
import {
  addProductInventoryItemAction,
  deleteProductInventoryItemAction,
  getProductInventoryAction,
  importProductInventoryTxtAction,
} from "@/lib/actions/delivery";
import type { Product, ProductInventoryItem } from "@/types/store";

export function ProductInventoryModal({
  product,
  onClose,
  onStockChanged,
}: {
  product: Product;
  onClose: () => void;
  onStockChanged: (productId: string, newStock: number) => void;
}) {
  const [tab, setTab] = useState<"single" | "txt">("single");
  const [items, setItems] = useState<ProductInventoryItem[]>([]);
  const [attachedFileName, setAttachedFileName] = useState<string | null>(product.delivery_file_name ?? null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [isPending, startTransition] = useTransition();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [twoFa, setTwoFa] = useState("");
  const [note, setNote] = useState("");

  const [txtMode, setTxtMode] = useState<"stock_lines" | "attach_file">("stock_lines");
  const [rawText, setRawText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  useEffect(() => {
    let active = true;
    getProductInventoryAction(product.id)
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setAttachedFileName(res.deliveryFileName);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [product.id]);

  function flash(msg: string) {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 3000);
  }

  function handleAddSingle(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await addProductInventoryItemAction({
        productId: product.id,
        accountEmail: email,
        accountPassword: password,
        twoFactorSecret: twoFa || null,
        extraNote: note || null,
      });
      if (!res.ok) {
        flash(res.error);
        return;
      }
      setItems((prev) => [res.item, ...prev]);
      onStockChanged(product.id, res.availableCount);
      setEmail("");
      setPassword("");
      setTwoFa("");
      setNote("");
      flash(`Akun ditambahkan! Stok tersedia: ${res.availableCount}`);
    });
  }

  function handleImportTxt(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const fd = new FormData();
      fd.set("product_id", product.id);
      fd.set("mode", txtMode);
      fd.set("raw_text", rawText);
      if (selectedFile) {
        fd.set("txt_file", selectedFile);
        fd.set("file_name", selectedFile.name);
      }
      const res = await importProductInventoryTxtAction(fd);
      if (!res.ok) {
        flash(res.error);
        return;
      }
      if (txtMode === "attach_file") {
        setAttachedFileName(res.fileName ?? "produk.txt");
        flash(`File ${res.fileName} berhasil dilampirkan ke produk.`);
      } else {
        setItems((prev) => [...res.items, ...prev]);
        onStockChanged(product.id, res.availableCount);
        flash(`Berhasil import ${res.importedCount} akun! Stok tersedia: ${res.availableCount}`);
      }
      setRawText("");
      setSelectedFile(null);
    });
  }

  function handleDelete(itemId: string) {
    startTransition(async () => {
      const res = await deleteProductInventoryItemAction(itemId, product.id);
      setItems((prev) => prev.filter((i) => i.id !== itemId));
      onStockChanged(product.id, res.availableCount);
      flash("Item akun dihapus.");
    });
  }

  const availableCount = items.filter((i) => i.status === "available").length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4 backdrop-blur-[2px]"
    >
      <div className="tdm-pop flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[26px] border border-[#E8EBF1] bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8EBF1] px-6 py-4">
          <div>
            <h2 className="text-base font-extrabold text-[#18181B]">
              Pengiriman &amp; Stok Akun Digital — {product.name}
            </h2>
            <p className="mt-0.5 text-xs text-[#71717A]">
              Format Akun (Email / Password / 2FA) &amp; Upload File <code className="font-mono">.txt</code>. Stok
              tersedia otomatis dikirim saat order di-approve.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F4F5F8] text-[#71717A] hover:text-[#18181B]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-6">
          {notice && (
            <div className="flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-2.5 text-xs font-bold text-[#15803D]">
              <Check size={14} />
              <span>{notice}</span>
            </div>
          )}

          {/* Mode Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5 rounded-full bg-[#F4F5F8] p-1">
              <button
                type="button"
                onClick={() => setTab("single")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  tab === "single" ? "bg-[#18181B] text-white" : "text-[#71717A]"
                }`}
              >
                <KeyRound size={13} />
                <span>Tambah Akun (PW &amp; 2FA)</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("txt")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  tab === "txt" ? "bg-[#1B2CC1] text-white" : "text-[#71717A]"
                }`}
              >
                <Upload size={13} />
                <span>Upload / Import .txt</span>
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="rounded-full bg-[#ECFDF5] px-2.5 py-1 font-bold text-[#15803D] tabular-nums">
                {availableCount} Stok Ready
              </span>
              {attachedFileName && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF1FD] px-2.5 py-1 font-mono text-[11px] font-bold text-[#1B2CC1]">
                  <FileText size={12} />
                  {attachedFileName}
                </span>
              )}
            </div>
          </div>

          {tab === "single" ? (
            <form
              onSubmit={handleAddSingle}
              className="grid gap-3 rounded-2xl border border-[#E8EBF1] bg-[#F7F8FB] p-4 sm:grid-cols-2"
            >
              <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
                <span>Email / Username Akun</span>
                <input
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="akun@domain.com"
                  className="input h-10 bg-white font-mono text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
                <span>Password (PW)</span>
                <input
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Pass#12345"
                  className="input h-10 bg-white font-mono text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
                <span>2FA / Secret Key / Backup Code</span>
                <input
                  value={twoFa}
                  onChange={(e) => setTwoFa(e.target.value)}
                  placeholder="JBSWY3DPEHPK3PXP (opsional)"
                  className="input h-10 bg-white font-mono text-xs"
                />
              </label>
              <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
                <span>Catatan / PIN / Masa Aktif</span>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Profile 2 · PIN 1234 · 30 Hari"
                  className="input h-10 bg-white text-xs"
                />
              </label>
              <button
                type="submit"
                disabled={isPending}
                className="pressable inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#1B2CC1] px-5 text-xs font-bold text-white hover:bg-[#142094] disabled:opacity-50 sm:col-span-2"
              >
                <Plus size={14} />
                <span>{isPending ? "Menyimpan..." : "Simpan ke Stok Akun"}</span>
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleImportTxt}
              className="space-y-3 rounded-2xl border border-[#E8EBF1] bg-[#F7F8FB] p-4"
            >
              <div className="flex flex-wrap gap-3 text-xs font-bold">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="txtMode"
                    checked={txtMode === "stock_lines"}
                    onChange={() => setTxtMode("stock_lines")}
                    className="accent-[#1B2CC1]"
                  />
                  <span>Parse per baris jadi Stok Akun (email|pw|2fa|catatan)</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="txtMode"
                    checked={txtMode === "attach_file"}
                    onChange={() => setTxtMode("attach_file")}
                    className="accent-[#1B2CC1]"
                  />
                  <span>Simpan sebagai file .txt lampiran produk</span>
                </label>
              </div>

              <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
                <span>Pilih File .txt</span>
                <input
                  type="file"
                  accept=".txt,text/plain"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  className="input bg-white py-2 text-xs"
                />
              </label>

              <label className="grid gap-1 text-[11px] font-bold text-[#3F3F46]">
                <span>Atau tempel isi akun / teks langsung (1 baris = 1 akun)</span>
                <textarea
                  rows={4}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder={"user1@mail.com|Pass123|JBSWY3DPEHPK3PXP|Aktif 30 hari\nuser2@mail.com:Pass456:2FASECRET"}
                  className="input min-h-24 bg-white font-mono text-xs"
                />
              </label>

              <button
                type="submit"
                disabled={isPending || (!selectedFile && !rawText.trim())}
                className="pressable inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#1B2CC1] px-5 text-xs font-bold text-white hover:bg-[#142094] disabled:opacity-50"
              >
                <Upload size={14} />
                <span>
                  {isPending
                    ? "Memproses..."
                    : txtMode === "stock_lines"
                      ? "Import File .txt ke Stok Akun"
                      : "Simpan Lampiran .txt ke Produk"}
                </span>
              </button>
            </form>
          )}

          {/* Inventory List */}
          <div>
            <p className="text-xs font-extrabold text-[#18181B]">Daftar Stok Akun ({items.length})</p>
            <div className="mt-2 max-h-60 space-y-2 overflow-y-auto">
              {loading ? (
                <p className="text-xs text-[#71717A]">Memuat stok akun...</p>
              ) : items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#E8EBF1] py-8 text-center text-xs text-[#71717A]">
                  Belum ada stok akun tersimpan untuk produk ini.
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E8EBF1] bg-white px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5 font-mono text-[11px]">
                      <p className="truncate font-bold text-[#18181B]">
                        {item.account_email} <span className="text-[#94A3B8]">|</span>{" "}
                        <span className="text-[#1B2CC1]">{item.account_password}</span>
                      </p>
                      <p className="truncate text-[10px] text-[#71717A]">
                        2FA: {item.two_factor_secret || "—"}
                        {item.extra_note ? ` · ${item.extra_note}` : ""}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        item.status === "available"
                          ? "bg-[#ECFDF5] text-[#15803D]"
                          : "bg-[#F0F2F7] text-[#71717A]"
                      }`}
                    >
                      {item.status === "available" ? "Ready" : "Terkirim"}
                    </span>
                    {item.status === "available" && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        aria-label="Hapus akun"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FEF2F2] text-[#DC2626] hover:bg-[#DC2626] hover:text-white"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
