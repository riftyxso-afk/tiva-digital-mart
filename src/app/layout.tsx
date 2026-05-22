import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { CartProvider } from "@/components/cart/cart-provider";
import { FloatingWhatsApp } from "@/components/site/floating-whatsapp";
import { Footer } from "@/components/site/footer";
import { Navbar } from "@/components/site/navbar";
import { PromoPopup } from "@/components/site/promo-popup";
import { getActivePromoPopup, getSiteSettings } from "@/lib/settings";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Tiva Digital Mart",
  description: "Bikin setup dan konten kamu lebih keren.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [settings, popup] = await Promise.all([getSiteSettings(), getActivePromoPopup()]);
  return (
    <html lang="id" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full text-[#1B1B1B]">
        <CartProvider>
          <Navbar settings={settings} />
          <main>{children}</main>
          <Footer />
          <FloatingWhatsApp />
          <PromoPopup popup={popup} />
        </CartProvider>
      </body>
    </html>
  );
}
