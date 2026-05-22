"use client";

import { useEffect, useState, useTransition } from "react";

type RedeemResult = { order_number?: string; products?: { name: string; digital_file_url: string | null; digital_delivery_note: string | null }[] };

export default function RedeemPage() {
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<RedeemResult | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const tokenParam = new URLSearchParams(window.location.search).get("token");
      if (tokenParam) setToken(tokenParam.toUpperCase());
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function redeem() {
    setError("");
    setResult(null);
    startTransition(async () => {
      const response = await fetch("/api/redeem/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) setError(data.error || "Redeem gagal.");
      else setResult(data);
    });
  }

  return (
    <section className="section-shell max-w-3xl py-10">
      <div className="market-card tdm-fade-up rounded-lg bg-white p-6">
        <h1 className="text-3xl font-black text-[#1B1B1B]">Redeem Produk</h1>
        <p className="mt-2 text-[#474747]">Token dari halaman status pesanan akan terisi otomatis. Kamu tinggal klik Redeem.</p>
        <div className="mt-4 rounded-lg bg-[#FFF7ED] p-4 text-sm text-[#9A3412]">
          <p className="font-bold">Peringatan token</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Token hanya bisa dipakai 1x.</li>
            <li>Token berlaku 14 hari sejak admin approve pembayaran.</li>
            <li>Jangan bagikan token ke orang lain.</li>
          </ul>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto]"><input value={token} onChange={(event) => setToken(event.target.value.toUpperCase())} placeholder="TIVA-XXXX-XXXX" className="input font-mono" /><button type="button" onClick={redeem} disabled={!token || isPending} className="pressable min-h-11 rounded-lg bg-[#307FE2] px-5 py-3 font-bold text-white disabled:opacity-50">{isPending ? "Memproses..." : "Redeem"}</button></div>
        {error && <p className="tdm-shake mt-4 rounded bg-[#E42B2B]/10 p-3 text-[#E42B2B]">{error}</p>}
      </div>

      {result && <div className="market-card tdm-fade-up mt-5 rounded-lg bg-white p-6"><h2 className="text-xl font-black text-[#1B1B1B]">Redeem Berhasil</h2><p className="mt-2 text-[#474747]">Order: {result.order_number}</p><div className="mt-4 grid gap-3">{result.products?.map((product) => <div key={product.name} className="rounded-lg bg-[#EAF2FC] p-4"><p className="font-bold text-[#1B1B1B]">{product.name}</p>{product.digital_file_url ? <a href={product.digital_file_url} target="_blank" className="mt-3 inline-flex rounded-lg bg-[#F46200] px-4 py-2 font-bold text-white">Buka / Download Produk</a> : <p className="mt-2 text-[#474747]">Link produk belum tersedia. Hubungi admin.</p>}<p className="mt-2 text-sm text-[#474747]">{product.digital_delivery_note}</p></div>)}</div></div>}
    </section>
  );
}
