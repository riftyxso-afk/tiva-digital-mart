"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { isValidImageUrl } from "@/lib/image";
import type { PromoPopup as PromoPopupType } from "@/types/store";

export function PromoPopup({ popup }: { popup: PromoPopupType | null }) {
  const [open, setOpen] = useState(false);
  const imageUrl = isValidImageUrl(popup?.image_url) ? popup?.image_url : null;

  useEffect(() => {
    if (!popup) return;
    if (window.sessionStorage.getItem(`promo-popup-${popup.id}`)) return;
    const timer = window.setTimeout(() => setOpen(true), 0);
    return () => window.clearTimeout(timer);
  }, [popup]);

  if (!popup || !open) return null;
  const activePopup = popup;

  function close() {
    window.sessionStorage.setItem(`promo-popup-${activePopup.id}`, "1");
    setOpen(false);
  }

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"><div className="tdm-pop market-card max-w-md overflow-hidden rounded-2xl bg-white text-[#1B1B1B]">{imageUrl && <Image src={imageUrl} alt={activePopup.title} width={640} height={360} unoptimized className="h-48 w-full object-cover" />}<div className="p-5"><h2 className="text-2xl font-black">{activePopup.title}</h2>{activePopup.body && <p className="mt-2 text-[#474747]">{activePopup.body}</p>}<div className="mt-5 flex flex-wrap gap-2">{activePopup.cta_url && activePopup.cta_label && <Link href={activePopup.cta_url} onClick={close} className="rounded-lg bg-[#307FE2] px-4 py-2 font-bold text-white">{activePopup.cta_label}</Link>}<button type="button" onClick={close} className="rounded-lg border border-[#E5E7EB] px-4 py-2 font-bold text-[#307FE2]">Tutup</button></div></div></div></div>;
}
