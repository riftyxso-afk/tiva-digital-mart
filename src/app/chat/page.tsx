import type { Metadata } from "next";
import { FullChatPage } from "@/components/chat/full-chat-page";
import { getSiteSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Crestt CS AI & Live Chat — Crestt Digital",
  description:
    "Asisten Gemini CS AI 24/7 dan Live Chat Admin realtime untuk cek produk, pembayaran QRIS/e-wallet, dan bantuan order.",
};

export const dynamic = "force-dynamic";

export default async function ChatPage() {
  const settings = await getSiteSettings();
  return <FullChatPage adminWhatsApp={settings.adminWhatsApp} />;
}
