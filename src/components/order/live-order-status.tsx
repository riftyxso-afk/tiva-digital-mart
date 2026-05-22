"use client";

import Link from "next/link";
import { Lock, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { orderStatusLabel, paymentStatusLabel } from "@/lib/format";

type Token = { id: string; token: string; status: string; is_used: boolean };
type LiveOrder = { id: string; order_number: string; payment_status: string; order_status: string; redeem_tokens: Token[] };

export function LiveOrderStatus({ initialOrder }: { initialOrder: LiveOrder }) {
  const [order, setOrder] = useState(initialOrder);
  const token = order.payment_status === "paid" && order.order_status === "approved" ? order.redeem_tokens?.[0] : null;
  const locked = !token;

  useEffect(() => {
    const timer = window.setInterval(async () => {
      const response = await fetch(`/api/orders/${initialOrder.id}/status`, { cache: "no-store" });
      if (response.ok) setOrder(await response.json());
    }, 3000);
    return () => window.clearInterval(timer);
  }, [initialOrder.id]);

  return (
    <div className="market-card tdm-fade-up mt-5 rounded-lg bg-white p-6">
      <p>Nomor order: <b>{order.order_number}</b></p>
      <p className="mt-2">Status pembayaran: <span className="font-bold text-[#F46200]">{paymentStatusLabel[order.payment_status] ?? order.payment_status}</span></p>
      <p>Status order: <span className="font-bold text-[#307FE2]">{orderStatusLabel[order.order_status] ?? order.order_status}</span></p>
      <p className="mt-2 text-sm text-[#474747]">Status diperbarui otomatis setiap beberapa detik.</p>
      {order.order_status === "waiting_payment" && <Link href={`/payment-instruction/${order.id}`} className="pressable mt-4 inline-flex min-h-11 rounded-lg bg-[#F46200] px-5 py-3 font-bold text-white">Lihat Instruksi Pembayaran</Link>}
      <div className={`relative mt-4 overflow-hidden rounded-lg p-4 ${locked ? "bg-slate-900 text-white" : "bg-[#EAF2FC] text-[#1B1B1B]"}`}>
        {[0, 1, 2, 3, 4, 5].map((item) => <span key={item} className="tdm-particle pointer-events-none absolute h-2 w-2 rounded-full bg-[#F46200]" style={{ left: `${12 + item * 15}%`, bottom: 12, animationDelay: `${item * 180}ms` }} />)}
        <div className="relative z-10">
          <p className="flex items-center gap-2 font-bold">{locked ? <Lock size={18} /> : <Sparkles size={18} />} Token Redeem</p>
          {locked ? <p className="mt-2 text-sm text-white/80">Token terkunci. Token akan muncul otomatis setelah admin approve pembayaran.</p> : <><p className="mt-2 font-mono text-xl font-black text-[#307FE2]">{token.token}</p><p className="text-sm text-[#474747]">Status: {token.is_used ? "Sudah digunakan" : token.status}</p>{!token.is_used && <Link href={`/redeem?token=${encodeURIComponent(token.token)}`} className="mt-3 inline-flex rounded-lg bg-[#307FE2] px-4 py-2 font-bold text-white">Redeem Produk</Link>}</>}
        </div>
      </div>
    </div>
  );
}
