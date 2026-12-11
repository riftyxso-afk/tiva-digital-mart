"use client";

import { usePathname } from "next/navigation";
import { FloatingChatWidget } from "@/components/site/floating-chat-widget";
import { Footer } from "@/components/site/footer";
import { Navbar } from "@/components/site/navbar";
import { PromoPopup } from "@/components/site/promo-popup";
import type { PromoPopup as PromoPopupType, SiteSettings } from "@/types/store";

export function StorefrontChrome({
  settings,
  popup,
  children,
}: {
  settings: SiteSettings;
  popup: PromoPopupType | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const hideChrome =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/sign-up") ||
    pathname === "/login" ||
    pathname === "/register";

  if (hideChrome) {
    return <main className="flex-1">{children}</main>;
  }

  const hideFloatingChat = pathname === "/chat";

  return (
    <>
      <Navbar settings={settings} />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} />
      {!hideFloatingChat && <FloatingChatWidget adminWhatsApp={settings.adminWhatsApp} />}
      <PromoPopup popup={popup} />
    </>
  );
}
