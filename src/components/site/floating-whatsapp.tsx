import { MessageCircle } from "lucide-react";
import { whatsappUrl } from "@/lib/whatsapp";

export function FloatingWhatsApp() {
  return (
    <a href={whatsappUrl()} target="_blank" className="fixed bottom-5 right-5 z-50 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#25D366] px-5 py-3 font-bold text-white shadow-[0_12px_24px_rgba(0,0,0,0.15)]">
      <MessageCircle size={18} /> Chat
    </a>
  );
}
