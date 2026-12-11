"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Megaphone, Sparkles, X } from "lucide-react";
import { isValidImageUrl } from "@/lib/image";
import type { PromoPopup as PromoPopupType } from "@/types/store";

export type PromoPopupPreviewData = {
  title: string;
  body?: string | null;
  image_url?: string | null;
  cta_label?: string | null;
  cta_url?: string | null;
  cta_prefix?: string | null;
  highlight_text?: string | null;
  popup_type?: "promo" | "announcement";
  display_mode?: "card" | "poster";
};

export function PromoPopupCard({
  popup,
  onClose,
  isPreview = false,
}: {
  popup: PromoPopupPreviewData;
  onClose?: () => void;
  isPreview?: boolean;
}) {
  const imageUrl = isValidImageUrl(popup.image_url) ? (popup.image_url as string) : null;
  const isPosterMode = popup.display_mode === "poster" && Boolean(imageUrl);
  const isAnnouncement = popup.popup_type === "announcement";
  const ctaPrefix = (popup.cta_prefix ?? "").trim() || (isAnnouncement ? "Informasi lengkapnya" : "Promo spesial");
  const ctaLabel = (popup.cta_label ?? "").trim();
  const ctaUrl = (popup.cta_url ?? "").trim();
  const isExternal = ctaUrl.startsWith("http://") || ctaUrl.startsWith("https://");

  const ctaContent = ctaLabel ? (
    <div className="flex w-full overflow-hidden rounded-2xl shadow-[0_12px_26px_rgba(15,23,42,0.28)]">
      <div className="flex items-center justify-center bg-[#101D7A] px-4 py-3 text-left text-[11px] font-bold leading-tight text-white">
        <span className="max-w-[92px]">{ctaPrefix}</span>
      </div>
      <div className="flex flex-1 items-center justify-center bg-white px-5 py-3 text-center text-[15px] font-extrabold text-[#1B2CC1] transition-colors group-hover:bg-[#EEF1FD]">
        {ctaLabel}
      </div>
    </div>
  ) : null;

  const renderCta = () => {
    if (!ctaContent) return null;
    if (isPreview || !ctaUrl) {
      return (
        <button
          type="button"
          onClick={onClose}
          className="pressable group block w-full"
        >
          {ctaContent}
        </button>
      );
    }
    if (isExternal) {
      return (
        <a
          href={ctaUrl}
          target="_blank"
          rel="noreferrer"
          onClick={onClose}
          className="pressable group block w-full"
        >
          {ctaContent}
        </a>
      );
    }
    return (
      <Link href={ctaUrl} onClick={onClose} className="pressable group block w-full">
        {ctaContent}
      </Link>
    );
  };

  if (isPosterMode && imageUrl) {
    return (
      <div className="relative w-full max-w-[390px] overflow-hidden rounded-[28px] border-[4px] border-[#3B82F6] bg-[#1B2CC1] shadow-[0_28px_70px_rgba(0,0,0,0.45)] sm:rounded-[32px]">
        <div className="relative">
          <Image
            src={imageUrl}
            alt={popup.title || "Pemberitahuan"}
            width={780}
            height={1040}
            unoptimized
            className="max-h-[56dvh] w-full object-cover sm:max-h-[68vh]"
          />
          {ctaContent && (
            <div className="absolute inset-x-3.5 bottom-3.5 sm:inset-x-4 sm:bottom-4">{renderCta()}</div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-[390px] overflow-hidden rounded-[28px] border-[4px] border-[#3B82F6] bg-gradient-to-b from-[#1B2CC1] via-[#1A33D8] to-[#1325A6] p-4 text-white shadow-[0_28px_70px_rgba(0,0,0,0.45)] sm:rounded-[32px] sm:p-6">
      {/* Subtle decorative glow blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#60A5FA]/20 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 -left-10 h-36 w-36 rounded-full bg-[#93C5FD]/15 blur-2xl"
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Badge */}
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#101D7A]/80 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#DBEAFE]">
          {isAnnouncement ? <Megaphone size={11} /> : <Sparkles size={11} />}
          <span>{isAnnouncement ? "Pemberitahuan Resmi" : "Promo Spesial"}</span>
        </span>

        {/* Top Headline */}
        <h2 className="mt-2.5 text-[21px] font-extrabold leading-tight tracking-tight text-white sm:mt-3 sm:text-[26px]">
          {popup.title || "Judul Pemberitahuan / Promo"}
        </h2>

        {/* Cream Highlight Card (matching reference image) */}
        {(popup.highlight_text || popup.body) && (
          <div className="mt-3.5 w-full rounded-[20px] border-2 border-[#1E3A8A] bg-[#FFFDF7] px-4 py-3.5 text-center shadow-[0_10px_24px_rgba(15,23,42,0.2)] sm:mt-4 sm:rounded-[22px] sm:px-5 sm:py-4">
            {popup.highlight_text && (
              <p className="text-[21px] font-extrabold leading-tight tracking-tight text-[#172554] sm:text-[26px]">
                {popup.highlight_text}
              </p>
            )}
            {popup.body && (
              <p
                className={`${
                  popup.highlight_text ? "mt-1.5 text-[13px] font-bold text-[#1E3A8A] sm:text-[14px]" : "text-[13px] font-bold text-[#172554] sm:text-[14px]"
                } whitespace-pre-line leading-snug`}
              >
                {popup.body}
              </p>
            )}
          </div>
        )}

        {/* Uploaded Image / Illustration Slot */}
        {imageUrl && (
          <div className="mt-3.5 w-full overflow-hidden rounded-[20px] border-2 border-white/25 bg-[#101D7A]/40 shadow-inner sm:mt-4 sm:rounded-[22px]">
            <Image
              src={imageUrl}
              alt={popup.title || "Gambar promo"}
              width={640}
              height={420}
              unoptimized
              className="max-h-[210px] w-full object-cover sm:max-h-[250px]"
            />
          </div>
        )}

        {/* Bottom Split CTA Bar */}
        {ctaContent && <div className="mt-5 w-full">{renderCta()}</div>}
      </div>
    </div>
  );
}

export function PromoPopup({ popup }: { popup: PromoPopupType | null }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!popup) return;
    const storageKey = `promo-popup-${popup.id}-${popup.updated_at}`;
    if (window.sessionStorage.getItem(storageKey)) return;
    const timer = window.setTimeout(() => setOpen(true), 250);
    return () => window.clearTimeout(timer);
  }, [popup]);

  useEffect(() => {
    if (!open || !popup) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        window.sessionStorage.setItem(`promo-popup-${popup.id}-${popup.updated_at}`, "1");
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, popup]);

  if (!popup || !open) return null;
  const activePopup = popup;

  function close() {
    window.sessionStorage.setItem(`promo-popup-${activePopup.id}-${activePopup.updated_at}`, "1");
    setOpen(false);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={activePopup.title}
      onClick={close}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0F172A]/72 p-4 py-6 backdrop-blur-[3px]"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="tdm-pop my-auto flex w-full max-w-[390px] flex-col items-center gap-3.5"
      >
        <PromoPopupCard popup={activePopup} onClose={close} />

        <button
          type="button"
          onClick={close}
          aria-label="Tutup pemberitahuan"
          className="pressable inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-[#0F172A]/85 px-5 text-xs font-bold text-white shadow-lg backdrop-blur-md hover:bg-[#1E293B]"
        >
          <X size={15} />
          <span>Tutup</span>
        </button>
      </div>
    </div>
  );
}
