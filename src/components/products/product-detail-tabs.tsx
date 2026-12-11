"use client";

import { useState } from "react";
import { CheckCircle2, KeyRound, ShieldCheck, ShieldOff, Sparkles, Zap } from "lucide-react";
import type { Product } from "@/types/store";

type TabId = "spesifikasi" | "aktivasi" | "garansi";

export function ProductDetailTabs({ product }: { product: Product }) {
  const [activeTab, setActiveTab] = useState<TabId>("spesifikasi");

  const tabs: { id: TabId; label: string }[] = [
    { id: "spesifikasi", label: "Spesifikasi & Fitur" },
    { id: "aktivasi", label: product.product_type === "digital" ? "Cara Redeem & Aktivasi" : "Pengiriman & Packing" },
    { id: "garansi", label: "Ketentuan Garansi" },
  ];

  const isDigital = product.product_type === "digital";

  return (
    <div className="mt-5 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      {/* Tab Bar */}
      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-[#EAECEF] px-5 pt-2">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative shrink-0 px-4 py-3 text-sm font-semibold transition-colors ${
                isActive ? "text-[#1B2CC1]" : "text-[#64748B] hover:text-[#1B1C1C]"
              }`}
            >
              {tab.label}
              {isActive && <span className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-t-full bg-[#1B2CC1]" />}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="p-5 sm:p-7">
        {activeTab === "spesifikasi" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-bold text-[#1B1C1C]">Deskripsi Produk</h2>
              <p className="mt-2.5 max-w-3xl whitespace-pre-line text-sm leading-7 text-[#434653]">
                {product.description || "Produk pilihan berkualitas tinggi dari Crestt Digital."}
              </p>
            </div>

            {product.benefits && product.benefits.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-[#1B1C1C]">Fitur &amp; Keunggulan Utama</h3>
                <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {product.benefits.map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-start gap-2.5 rounded-xl border border-[#F1F5F9] bg-[#FAFBFD] px-3.5 py-2.5 text-sm text-[#1B1C1C]"
                    >
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[#16A34A]" />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 4-Card Trust Highlights Grid (Exact Moonpedia frame_17 style) */}
            <div className="grid gap-3 md:grid-cols-2">
              <div className="flex items-start gap-3 rounded-xl border border-[#EEF0F4] bg-[#F8F9FC] p-4">
                <Sparkles size={18} className="mt-0.5 shrink-0 text-[#1B2CC1]" />
                <div>
                  <p className="text-sm font-bold text-[#1B1C1C]">Akses Penuh &amp; Terkurasi</p>
                  <p className="mt-1 text-xs leading-5 text-[#64748B]">
                    Setiap produk dicek langsung sebelum dikirim agar siap digunakan tanpa kendala.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-[#EEF0F4] bg-[#F8F9FC] p-4">
                <KeyRound size={18} className="mt-0.5 shrink-0 text-[#1B2CC1]" />
                <div>
                  <p className="text-sm font-bold text-[#1B1C1C]">100% Privat &amp; Keamanan Terjaga</p>
                  <p className="mt-1 text-xs leading-5 text-[#64748B]">
                    Data pemesanan dan token redeem bersifat unik serta hanya dapat diklaim oleh pembeli.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-[#EEF0F4] bg-[#F8F9FC] p-4">
                <Zap size={18} className="mt-0.5 shrink-0 text-[#1B2CC1]" />
                <div>
                  <p className="text-sm font-bold text-[#1B1C1C]">
                    {isDigital ? "Pengiriman Token Praktis" : "Pengiriman Ekspedisi Aman"}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-[#64748B]">
                    {isDigital
                      ? "Begitu pembayaran disetujui, kode redeem langsung muncul di halaman Status Pesanan."
                      : "Pesanan fisik dikemas rapi dan nomor resi langsung diperbarui di halaman Status Pesanan."}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-[#EEF0F4] bg-[#F8F9FC] p-4">
                <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[#16A34A]" />
                <div>
                  <p className="text-sm font-bold text-[#1B1C1C]">Support Admin Responsif</p>
                  <p className="mt-1 text-xs leading-5 text-[#64748B]">
                    Tim admin siap membantu via WhatsApp mulai dari pembayaran hingga produk aktif dipakai.
                  </p>
                </div>
              </div>
            </div>

            {/* Ringkasan Teknis Produk Table (Exact Moonpedia frame_17 style) */}
            <div className="overflow-hidden rounded-xl border border-[#E5E7EB]">
              <div className="border-b border-[#E5E7EB] bg-[#F8F9FC] px-4 py-3">
                <h3 className="text-sm font-bold text-[#1B1C1C]">Ringkasan Teknis Produk</h3>
              </div>
              <dl className="divide-y divide-[#F1F5F9] text-sm">
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[240px_1fr]">
                  <dt className="text-[#64748B]">Jenis Produk</dt>
                  <dd className="font-semibold text-[#1B1C1C]">{isDigital ? "Produk Digital" : "Produk Fisik"}</dd>
                </div>
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[240px_1fr]">
                  <dt className="text-[#64748B]">Kategori</dt>
                  <dd className="font-semibold text-[#1B1C1C]">{product.categories?.name ?? "Umum"}</dd>
                </div>
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[240px_1fr]">
                  <dt className="text-[#64748B]">Berat / Ongkos Kirim</dt>
                  <dd className="font-semibold text-[#1B1C1C]">
                    {isDigital ? "Bebas Ongkir (Digital)" : `${product.weight ?? 300} gram`}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[240px_1fr]">
                  <dt className="text-[#64748B]">Metode Pengiriman</dt>
                  <dd className="font-semibold text-[#16A34A]">
                    {isDigital
                      ? product.digital_delivery_note || "Kode Redeem Token di Website & WhatsApp"
                      : "Kurir Reguler / Express (2–5 Hari Kerja)"}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[240px_1fr]">
                  <dt className="text-[#64748B]">Status Garansi</dt>
                  <dd className={`font-semibold ${product.has_warranty ? "text-[#16A34A]" : "text-[#B45309]"}`}>
                    {product.has_warranty
                      ? `Bergaransi (${product.warranty_text || "Garansi Produk"})`
                      : "Non-Garansi (No Warranty)"}
                  </dd>
                </div>
                <div className="grid grid-cols-1 gap-1 px-4 py-3 sm:grid-cols-[240px_1fr]">
                  <dt className="text-[#64748B]">Ketersediaan Stok</dt>
                  <dd className="font-semibold text-[#16A34A] tabular-nums">{product.stock} unit tersedia</dd>
                </div>
              </dl>
            </div>
          </div>
        )}

        {activeTab === "aktivasi" && (
          <ol className="grid max-w-2xl gap-3 text-sm text-[#434653]">
            {(isDigital
              ? [
                  "Klik Beli Sekarang atau Tambah Keranjang, lalu lengkapi formulir checkout.",
                  "Lakukan pembayaran via QRIS, Transfer Bank, atau E-Wallet sesuai instruksi.",
                  "Kirim bukti pembayaran ke WhatsApp admin untuk verifikasi cepat.",
                  "Setelah disetujui, kode Redeem Token akan muncul otomatis di halaman Status Pesanan.",
                  "Buka menu Redeem dan klik klaim untuk mengakses/mengunduh file produk digitalmu.",
                ]
              : [
                  "Klik Beli Sekarang dan pastikan alamat pengiriman serta nomor WhatsApp aktif.",
                  "Pilih metode pengiriman Reguler atau Express dan selesaikan pembayaran.",
                  "Konfirmasikan bukti pembayaran ke WhatsApp admin.",
                  "Pesanan segera dikemas dan nomor resi akan diperbarui di halaman Status Pesanan.",
                ]
            ).map((step, index) => (
              <li key={step} className="flex items-start gap-3 rounded-xl border border-[#F1F5F9] bg-[#FAFBFD] p-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#1B2CC1] text-xs font-bold text-white">
                  {index + 1}
                </span>
                <span className="leading-6">{step}</span>
              </li>
            ))}
          </ol>
        )}

        {activeTab === "garansi" && (
          <div className="max-w-2xl space-y-3 text-sm leading-6 text-[#434653]">
            {product.has_warranty ? (
              <>
                <div className="inline-flex items-center gap-2 rounded-xl border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-2 text-xs font-bold text-[#15803D]">
                  <ShieldCheck size={15} />
                  <span>Produk Bergaransi: {product.warranty_text || "Garansi Resmi Crestt Digital"}</span>
                </div>
                <p>
                  Transaksi untuk produk ini dilengkapi perlindungan garansi <b>{product.warranty_text || "resmi"}</b> dengan bantuan penuh dari tim admin <b>Crestt Digital</b>.
                </p>
                <ul className="list-disc space-y-2 pl-5">
                  <li>Simpan nomor order (<code>CRD-...</code>) sebagai syarat klaim garansi ke admin via Live Chat / WhatsApp.</li>
                  <li>Untuk produk digital, pastikan tidak melanggar ketentuan penggunaan akun (misalnya mengubah data keamanan bila dilarang pada catatan pengiriman).</li>
                  <li>Untuk produk fisik, sertakan video unboxing apabila terdapat kendala saat paket diterima.</li>
                </ul>
              </>
            ) : (
              <>
                <div className="inline-flex items-center gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2 text-xs font-bold text-[#B45309]">
                  <ShieldOff size={15} />
                  <span>Produk Non-Garansi (No Warranty)</span>
                </div>
                <p>
                  Produk ini merupakan edisi <b>Non-Garansi (No Warranty)</b> sesuai informasi katalog. Pastikan sudah membaca deskripsi dan ketentuan sebelum melakukan checkout.
                </p>
                <ul className="list-disc space-y-2 pl-5">
                  <li>Segera cek login dan fungsi produk sesaat setelah data pengiriman diterima di halaman pesanan.</li>
                  <li>Tidak mencakup penggantian/refund setelah produk berhasil dikirim, namun tim CS tetap siap membantu panduan pemakaian dasar.</li>
                </ul>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
