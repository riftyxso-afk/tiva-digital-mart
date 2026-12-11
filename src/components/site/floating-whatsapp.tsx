import Image from "next/image";
import { MessageSquareText } from "lucide-react";
import { whatsappUrl } from "@/lib/whatsapp";

export function FloatingWhatsApp({ adminWhatsApp }: { adminWhatsApp?: string }) {
  const href = whatsappUrl(undefined, adminWhatsApp);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-2.5">
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label="Asisten Crestt Digital"
        className="pressable group relative flex h-12 w-12 items-center justify-center rounded-full border border-[#E5E7EB] bg-white p-1 shadow-[0_8px_24px_rgba(15,23,42,0.12)] hover:border-[#1B2CC1]/40"
      >
        <Image
          src="/images/mascot-helper.jpg"
          alt="Asisten Crestt"
          width={44}
          height={44}
          unoptimized
          className="h-full w-full rounded-full object-cover transition-transform duration-200 group-hover:scale-105"
        />
        <span className="absolute -right-0.5 -top-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white bg-[#16A34A]" />
      </a>

      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="pressable inline-flex h-11 items-center gap-2 rounded-xl bg-[#1B2CC1] px-4 text-sm font-semibold text-white shadow-[0_10px_26px_rgba(27,44,193,0.32)] hover:bg-[#16239E]"
      >
        <MessageSquareText size={17} />
        <span>Chat Penjual</span>
      </a>
    </div>
  );
}
