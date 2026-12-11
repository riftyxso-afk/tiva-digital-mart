import Image from "next/image";
import Link from "next/link";
import { MessageCircle, Send, ShieldCheck } from "lucide-react";
import { isValidImageUrl } from "@/lib/image";
import { whatsappUrl } from "@/lib/whatsapp";
import type { SiteSettings } from "@/types/store";

const paymentBadges = [
  { name: "QRIS", src: "/images/payments/qris.svg", heightClass: "h-4" },
  { name: "BCA", src: "/images/payments/bca.svg", heightClass: "h-3.5" },
  { name: "Mandiri", src: "/images/payments/mandiri.svg", heightClass: "h-3.5" },
  { name: "SeaBank", src: "/images/payments/seabank.svg", heightClass: "h-4" },
  { name: "GoPay", src: "/images/payments/gopay.svg", heightClass: "h-3.5" },
  { name: "OVO", src: "/images/payments/ovo.svg", heightClass: "h-3.5" },
  { name: "DANA", src: "/images/payments/dana.svg", heightClass: "h-3.5" },
  { name: "ShopeePay", src: "/images/payments/shopeepay.svg", heightClass: "h-4" },
];

function splitBrandName(name: string) {
  const trimmed = (name || "Crestt Digital").trim();
  const parts = trimmed.split(/\s+/);
  if (parts.length >= 2) return { first: parts[0], rest: ` ${parts.slice(1).join(" ")}` };
  const mid = Math.ceil(trimmed.length / 2);
  return { first: trimmed.slice(0, mid), rest: trimmed.slice(mid) };
}

export function Footer({ settings }: { settings?: SiteSettings }) {
  const brandName = settings?.brandText || "Crestt Digital";
  const brand = splitBrandName(brandName);
  const logoSrc = isValidImageUrl(settings?.logoUrl) ? settings!.logoUrl : "/images/crestt-logo.png";
  const waLink = whatsappUrl(undefined, settings?.adminWhatsApp);

  return (
    <footer className="mt-16 border-t border-[#E5E7EB] bg-white text-[#434653]">
      <div className="section-shell grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.55fr_1fr_1fr_1fr_1.35fr]">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="h-9 w-9 overflow-hidden rounded-[10px] bg-[#1B2CC1] shadow-[0_4px_12px_rgba(27,44,193,0.25)] ring-1 ring-black/10">
              <Image
                src={logoSrc}
                alt={brandName}
                width={36}
                height={36}
                unoptimized
                className="h-full w-full object-cover"
              />
            </div>
            <span className="text-[19px] font-extrabold tracking-tight">
              <span className="text-[#1B2CC1]">{brand.first}</span>
              <span className="text-[#1B1C1C]">{brand.rest}</span>
            </span>
          </Link>

          <p className="mt-4 max-w-xs text-[13px] leading-6 text-[#64748B]">
            Platform marketplace produk digital, prompt AI, template kreator, setup aesthetic, dan gaming gear pilihan
            dalam satu katalog praktis.
          </p>

          <div className="mt-4 flex items-center gap-2 text-xs text-[#64748B]">
            <span>Dikelola oleh</span>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#E5E7EB] bg-[#F8F9FC] px-2 py-0.5 font-semibold text-[#1B1C1C]">
              <ShieldCheck size={13} className="text-[#1B2CC1]" />
              Crestt Team
            </span>
          </div>

          <div className="mt-5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">Media Sosial</p>
            <div className="mt-2.5 flex items-center gap-2">
              <a
                href={waLink}
                target="_blank"
                rel="noreferrer"
                aria-label="WhatsApp Admin"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#434653] transition-colors hover:border-[#1B2CC1]/40 hover:bg-[#EEF1FD] hover:text-[#1B2CC1]"
              >
                <MessageCircle size={16} />
              </a>
              <Link
                href="/products"
                aria-label="Katalog Instagram"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#434653] transition-colors hover:border-[#1B2CC1]/40 hover:bg-[#EEF1FD] hover:text-[#1B2CC1]"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </Link>
              <Link
                href="/redeem"
                aria-label="Redeem Digital"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] text-[#434653] transition-colors hover:border-[#1B2CC1]/40 hover:bg-[#EEF1FD] hover:text-[#1B2CC1]"
              >
                <Send size={16} />
              </Link>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#1B1C1C]">Marketplace</h3>
          <ul className="mt-4 grid gap-2.5 text-[13px] text-[#64748B]">
            <li>
              <Link href="/products" className="transition-colors hover:text-[#1B2CC1]">
                Semua Produk
              </Link>
            </li>
            <li>
              <Link href="/products?category=produk-digital" className="transition-colors hover:text-[#1B2CC1]">
                Produk Digital &amp; AI
              </Link>
            </li>
            <li>
              <Link href="/products?category=setup-aesthetic" className="transition-colors hover:text-[#1B2CC1]">
                Setup Aesthetic
              </Link>
            </li>
            <li>
              <Link href="/products?category=gaming-gear" className="transition-colors hover:text-[#1B2CC1]">
                Gaming Gear
              </Link>
            </li>
            <li>
              <Link href="/products?category=creator-tools" className="transition-colors hover:text-[#1B2CC1]">
                Creator Tools
              </Link>
            </li>
            <li>
              <Link href="/products?sort=promo" className="transition-colors hover:text-[#1B2CC1]">
                Flash &amp; Promo Diskon
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#1B1C1C]">Layanan &amp; Akses</h3>
          <ul className="mt-4 grid gap-2.5 text-[13px] text-[#64748B]">
            <li>
              <Link href="/track-order" className="transition-colors hover:text-[#1B2CC1]">
                Track Order (Lacak Pesanan)
              </Link>
            </li>
            <li>
              <Link href="/chat" className="transition-colors hover:text-[#1B2CC1]">
                Crestt CS AI &amp; Live Chat
              </Link>
            </li>
            <li>
              <Link href="/cart" className="transition-colors hover:text-[#1B2CC1]">
                Keranjang Belanja
              </Link>
            </li>
            <li>
              <Link href="/redeem" className="transition-colors hover:text-[#1B2CC1]">
                Redeem Produk Digital
              </Link>
            </li>
            <li>
              <Link href="/checkout" className="transition-colors hover:text-[#1B2CC1]">
                Checkout Pesanan
              </Link>
            </li>
            <li>
              <Link href="/admin" className="transition-colors hover:text-[#1B2CC1]">
                Admin Dashboard
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#1B1C1C]">Bantuan &amp; Info</h3>
          <ul className="mt-4 grid gap-2.5 text-[13px] text-[#64748B]">
            <li>
              <Link href="/#komunitas" className="transition-colors hover:text-[#1B2CC1]">
                Komunitas Resmi
              </Link>
            </li>
            <li>
              <Link href="/#faq" className="transition-colors hover:text-[#1B2CC1]">
                Cara Bertransaksi
              </Link>
            </li>
            <li>
              <Link href="/#faq" className="transition-colors hover:text-[#1B2CC1]">
                Pertanyaan Umum (FAQ)
              </Link>
            </li>
            <li>
              <a href={waLink} target="_blank" rel="noreferrer" className="transition-colors hover:text-[#1B2CC1]">
                Hubungi Admin WhatsApp
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#1B1C1C]">Metode Pembayaran</h3>
          <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            {paymentBadges.map((badge) => (
              <div
                key={badge.name}
                title={badge.name}
                className="flex h-10 items-center justify-center rounded-lg border border-[#EAECEF] bg-white px-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
              >
                <Image
                  src={badge.src}
                  alt={badge.name}
                  width={68}
                  height={22}
                  unoptimized
                  className={`${badge.heightClass} w-auto max-w-full object-contain`}
                />
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12px] leading-5 text-[#64748B]">
            Transaksi praktis dengan verifikasi cepat &amp; pendampingan langsung via WhatsApp.
          </p>
        </div>
      </div>

      <div className="border-t border-[#F1F5F9] pb-24 pt-5 text-center text-xs text-[#94A3B8] md:pb-5">
        <div className="section-shell">
          © {new Date().getFullYear()} {brandName}. Seluruh hak cipta dilindungi undang-undang.
        </div>
      </div>
    </footer>
  );
}
