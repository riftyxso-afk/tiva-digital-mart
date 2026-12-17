import type { Metadata } from "next";
import { FullChatPage } from "@/components/chat/full-chat-page";

export const metadata: Metadata = {
  title: "Crestt CS AI & Live Chat — Crestt Digital",
  description:
    "Asisten Gemini CS AI 24/7 dan Live Chat Admin realtime untuk cek produk, pembayaran QRIS, dan bantuan order.",
};

export const dynamic = "force-dynamic";

export default function ChatPage() {
  return <FullChatPage />;
}
