"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Link2, Trash2, UploadCloud } from "lucide-react";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_RAW_BYTES = 10 * 1024 * 1024; // 10 MB before client optimization
const OPTIMIZE_THRESHOLD = 650 * 1024; // Compress > 650 KB for fast upload & snappy storefront
const MAX_DIMENSION = 1200;

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function optimizeImageFile(file: File): Promise<File> {
  if (file.type === "image/gif" || file.size <= OPTIMIZE_THRESHOLD) {
    return file;
  }

  return new Promise<File>((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const targetMime = file.type === "image/png" ? "image/webp" : "image/jpeg";
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const ext = targetMime === "image/webp" ? ".webp" : ".jpg";
            const baseName = file.name.replace(/\.[^.]+$/, "") || "product";
            resolve(new File([blob], `${baseName}${ext}`, { type: targetMime }));
          },
          targetMime,
          0.88,
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export function ProductImageUploader({
  initialUrl = "",
  value,
  onUrlChange,
}: {
  initialUrl?: string;
  value?: string;
  onUrlChange?: (nextUrl: string) => void;
}) {
  const isControlled = value !== undefined;
  const [internalUrl, setInternalUrl] = useState(initialUrl);
  const currentUrl = isControlled ? value : internalUrl;

  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [selectedInfo, setSelectedInfo] = useState<{ name: string; size: number } | null>(null);
  const [clearImage, setClearImage] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [processing, setProcessing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (localPreview) URL.revokeObjectURL(localPreview);
    };
  }, [localPreview]);

  function updateUrl(next: string) {
    if (!isControlled) setInternalUrl(next);
    onUrlChange?.(next);
    setImgBroken(false);
    setClearImage(false);
  }

  async function applyFile(rawFile: File | null | undefined) {
    if (!rawFile) return;
    setErrorMsg("");

    if (!ALLOWED_TYPES.has(rawFile.type)) {
      setErrorMsg("Format foto harus JPG, PNG, WebP, atau GIF.");
      return;
    }
    if (rawFile.size > MAX_RAW_BYTES) {
      setErrorMsg("Ukuran foto terlalu besar (maksimal 10 MB).");
      return;
    }

    setProcessing(true);
    try {
      const finalFile = await optimizeImageFile(rawFile);
      if (finalFile.size > 5 * 1024 * 1024) {
        setErrorMsg("Ukuran foto setelah optimasi masih di atas 5 MB. Gunakan gambar lebih kecil.");
        return;
      }

      if (fileInputRef.current && typeof DataTransfer !== "undefined") {
        try {
          const dt = new DataTransfer();
          dt.items.add(finalFile);
          fileInputRef.current.files = dt.files;
        } catch {
          // Keep native file input selection if browser blocks programmatic files assignment
        }
      }

      const nextPreview = URL.createObjectURL(finalFile);
      setLocalPreview((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextPreview;
      });
      setSelectedInfo({ name: finalFile.name, size: finalFile.size });
      setClearImage(false);
      setImgBroken(false);
    } finally {
      setProcessing(false);
    }
  }

  function handleClearPhoto() {
    setLocalPreview((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setSelectedInfo(null);
    setErrorMsg("");
    setImgBroken(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    updateUrl("");
    setClearImage(true);
  }

  const displaySrc = localPreview || (!clearImage && currentUrl.trim() ? currentUrl.trim() : null);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#71717A]">Foto Produk</span>
        <button
          type="button"
          onClick={() => setShowUrlInput((s) => !s)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1B2CC1] hover:underline"
        >
          <Link2 size={11} />
          <span>{showUrlInput ? "Sembunyikan URL" : "Atau pakai URL"}</span>
        </button>
      </div>

      <input
        ref={fileInputRef}
        name="image_file"
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={(e) => void applyFile(e.target.files?.[0])}
        className="sr-only"
      />
      <input type="hidden" name="clear_image" value={clearImage ? "1" : "0"} />
      {!showUrlInput && <input type="hidden" name="image_url" value={clearImage ? "" : currentUrl} />}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          void applyFile(e.dataTransfer.files?.[0]);
        }}
        className={`flex flex-col gap-3 rounded-[16px] border-2 border-dashed p-3.5 transition-colors sm:flex-row sm:items-center ${
          dragActive
            ? "border-[#1B2CC1] bg-[#EEF1FD]/70"
            : "border-[#D6DCE8] bg-[#F7F8FB] hover:border-[#1B2CC1]/50"
        }`}
      >
        {/* Square Live Preview */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="group relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2E6EE] bg-white shadow-xs"
          title="Klik untuk pilih foto produk"
        >
          {displaySrc && !imgBroken ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={displaySrc}
              alt="Preview foto produk"
              onError={() => setImgBroken(true)}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-1 text-[#94A3B8]">
              <ImagePlus size={22} />
              <span className="text-[9px] font-bold">Foto 1:1</span>
            </div>
          )}
        </button>

        {/* Actions & File Status */}
        <div className="min-w-0 flex-1 space-y-2">
          <div>
            <p className="text-xs font-bold text-[#18181B]">
              {processing
                ? "Mengoptimalkan foto..."
                : selectedInfo
                  ? selectedInfo.name
                  : displaySrc && !imgBroken
                    ? "Foto produk terpasang"
                    : "Upload foto produk dari galeri / komputer"}
            </p>
            <p className="mt-0.5 text-[11px] text-[#71717A]">
              {selectedInfo
                ? `${formatBytes(selectedInfo.size)} • Siap disimpan ke katalog`
                : "Seret foto ke sini atau klik tombol upload • JPG, PNG, WebP (maks 5 MB)"}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={processing}
              onClick={() => fileInputRef.current?.click()}
              className="pressable inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1B2CC1] px-3 text-[11px] font-bold text-white shadow-xs hover:bg-[#142094] disabled:opacity-60"
            >
              <UploadCloud size={13} />
              <span>{displaySrc && !imgBroken ? "Ganti Foto" : "Upload Foto"}</span>
            </button>

            {(displaySrc || selectedInfo) && (
              <button
                type="button"
                onClick={handleClearPhoto}
                className="pressable inline-flex h-8 items-center gap-1 rounded-lg border border-[#FECACA] bg-white px-2.5 text-[11px] font-bold text-[#B91C1C] hover:bg-[#FEF2F2]"
              >
                <Trash2 size={12} />
                <span>Hapus</span>
              </button>
            )}
          </div>

          {errorMsg && <p className="text-[11px] font-semibold text-[#DC2626]">{errorMsg}</p>}
        </div>
      </div>

      {showUrlInput && (
        <input
          name="image_url"
          value={currentUrl}
          onChange={(e) => updateUrl(e.target.value)}
          placeholder="https://... atau /images/prod-chatgpt-plus-codex.png"
          className="input h-9 rounded-xl bg-white font-mono text-[11px]"
        />
      )}
    </div>
  );
}
