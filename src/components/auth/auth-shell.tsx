"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

const partners = ["QRIS", "BCA", "GoPay", "OVO", "DANA"];

export function AuthShell({
  kicker,
  headlineLine1,
  headlineLine2,
  title,
  subtitle,
  children,
}: {
  kicker: string;
  headlineLine1: string;
  headlineLine2: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F5F8] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-4 flex w-full max-w-[1160px] items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-full border border-[#E8EBF1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3F3F46] shadow-xs transition-colors hover:border-[#1B2CC1]/30 hover:text-[#1B2CC1]"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke Storefront</span>
        </Link>
        <Link
          href="/admin"
          className="text-xs font-semibold text-[#71717A] transition-colors hover:text-[#1B2CC1]"
        >
          Admin CRM Dashboard →
        </Link>
      </div>

      <div className="tdm-fade-up grid w-full max-w-[1160px] overflow-hidden rounded-[28px] border border-[#E8EBF1] bg-white p-4 shadow-[0_14px_40px_rgba(15,23,42,0.06)] sm:p-5 lg:min-h-[720px] lg:grid-cols-[500px_1fr] lg:gap-6">
        {/* Left Liquid Royal Cobalt Panel (Exact FigCraft A1/A2 Screen) */}
        <div className="relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-[22px] bg-gradient-to-br from-[#1B2CC1] via-[#2538E8] to-[#0F1B7A] p-7 text-white sm:p-10">
          {/* Silky layered liquid glow orbs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 bottom-8 h-80 w-80 rounded-full bg-[#0EA5E9]/40 blur-[90px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-96 w-96 rounded-full bg-[#6366F1]/55 blur-[100px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-10 top-28 h-[420px] w-80 rounded-full bg-[#0B1148]/50 blur-[80px]"
          />

          <div className="relative z-10 space-y-8">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="h-9 w-9 overflow-hidden rounded-[10px] bg-[#1B2CC1] shadow-[0_6px_16px_rgba(0,0,0,0.28)] ring-1 ring-white/30">
                <Image
                  src="/images/crestt-logo.png"
                  alt="Crestt Digital"
                  width={36}
                  height={36}
                  unoptimized
                  className="h-full w-full object-cover"
                />
              </span>
              <span className="text-sm font-extrabold tracking-tight text-white">Crestt Digital</span>
            </Link>

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#DBEAFE] sm:text-sm">{kicker}</p>
              <h2 className="text-3xl font-bold leading-[1.14] tracking-tight text-white sm:text-[38px]">
                {headlineLine1}
                <br />
                {headlineLine2}
              </h2>
            </div>
          </div>

          <div className="relative z-10 mt-10 pt-4 text-center">
            <p className="text-[11px] font-semibold text-[#C7D2FE]">Didukung pembayaran terpercaya</p>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-extrabold tracking-tight text-white/85">
              {partners.map((partner) => (
                <span key={partner}>{partner}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex items-center justify-center px-2 py-8 sm:px-8 lg:px-10">
          <div className="w-full max-w-[420px]">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-[30px]">{title}</h1>
              <p className="mt-1.5 text-sm leading-6 text-[#71717A]">{subtitle}</p>
            </div>
            <div className="mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
