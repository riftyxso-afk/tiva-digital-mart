import { Suspense } from "react";
import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import { IBM_Plex_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { CartProvider } from "@/components/cart/cart-provider";
import { NavigationLoader } from "@/components/site/navigation-loader";
import { StorefrontChrome } from "@/components/site/storefront-chrome";
import { getActivePromoPopup, getSiteSettings, toPublicSettings } from "@/lib/settings";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-mono-code",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Crestt Digital | Marketplace Produk Digital & Setup Kreator",
  description:
    "Marketplace produk digital, prompt AI, template kreator, setup aesthetic, dan gaming gear terpercaya di Indonesia dengan konfirmasi cepat & redeem praktis.",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [settings, popup] = await Promise.all([getSiteSettings(), getActivePromoPopup()]);

  return (
    <html lang="id" className={`${plusJakartaSans.variable} ${ibmPlexMono.variable} h-full antialiased`}>
      <body className="flex min-h-screen flex-col bg-[#F8F9FC] font-sans text-[#1B1C1C]">
        <Suspense fallback={null}>
          <NavigationLoader />
        </Suspense>
        <ClerkProvider>
          <CartProvider>
          <StorefrontChrome settings={toPublicSettings(settings)} popup={popup}>
          {children}
          </StorefrontChrome>
          </CartProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
