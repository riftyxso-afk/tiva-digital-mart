import type { Metadata } from "next";
import { Suspense } from "react";
import { TrackOrderClient } from "@/components/order/track-order-client";

export const metadata: Metadata = {
  title: "Track Order — Crestt Digital",
  description: "Lacak status pesanan, verifikasi pembayaran QRIS/e-wallet, dan progres pengiriman produk digital maupun fisik secara real-time.",
};

export default function TrackOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center bg-[#F4F5F8] text-sm font-semibold text-[#64748B]">
          Memuat halaman Track Order...
        </div>
      }
    >
      <TrackOrderClient />
    </Suspense>
  );
}
