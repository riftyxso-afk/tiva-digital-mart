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
    <div className="flex min-h-[100dvh] flex-col items-center justify-start bg-[#F4F5F8] px-3 py-4 sm:justify-center sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-3 flex w-full max-w-[1140px] items-center justify-between gap-2 sm:mb-4">
        <Link
          href="/"
          className="pressable inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E8EBF1] bg-white px-3 text-xs font-semibold text-[#3F3F46] shadow-xs transition-colors hover:border-[#1B2CC1]/30 hover:text-[#1B2CC1] sm:px-3.5"
        >
          <ArrowLeft size={14} />
          <span>Kembali</span>
          <span className="hidden sm:inline">ke Storefront</span>
        </Link>

        <Link href="/" className="inline-flex items-center gap-2 lg:hidden">
          <span className="h-7 w-7 overflow-hidden rounded-[8px] bg-[#1B2CC1] shadow-xs ring-1 ring-black/10">
            <Image
              src="/images/crestt-logo.png"
              alt="Crestt Digital"
              width={28}
              height={28}
              unoptimized
              className="h-full w-full object-cover"
            />
          </span>
          <span className="text-xs font-extrabold tracking-tight text-[#18181B]">Crestt Digital</span>
        </Link>
      </div>

      <div className="tdm-fade-up grid w-full max-w-[1140px] min-w-0 overflow-hidden rounded-[22px] border border-[#E8EBF1] bg-white p-4 shadow-[0_14px_40px_rgba(15,23,42,0.06)] sm:rounded-[28px] sm:p-5 lg:min-h-[680px] lg:grid-cols-[480px_1fr] lg:gap-6">
        {/* Compact Mobile Brand Header Strip (< lg) */}
        <div className="relative mb-5 overflow-hidden rounded-2xl bg-gradient-to-r from-[#1B2CC1] via-[#2538E8] to-[#12209A] px-4 py-3.5 text-white lg:hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#60A5FA]/35 blur-2xl"
          />
          <div className="relative z-10 flex items-center gap-3">
            <span className="h-10 w-10 shrink-0 overflow-hidden rounded-[11px] bg-[#1B2CC1] shadow-md ring-1 ring-white/30">
              <Image
                src="/images/crestt-logo.png"
                alt="Crestt Digital"
                width={40}
                height={40}
                unoptimized
                className="h-full w-full object-cover"
              />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-[#DBEAFE]">{kicker}</p>
              <p className="truncate text-sm font-extrabold tracking-tight text-white">
                {headlineLine1} {headlineLine2}
              </p>
            </div>
          </div>
        </div>

        {/* Left Liquid Royal Cobalt Panel (Desktop lg+) */}
        <div className="relative hidden flex-col justify-between overflow-hidden rounded-[22px] bg-gradient-to-br from-[#1B2CC1] via-[#2538E8] to-[#0F1B7A] p-10 text-white lg:flex">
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
              <p className="text-sm font-medium text-[#DBEAFE]">{kicker}</p>
              <h2 className="text-[38px] font-bold leading-[1.14] tracking-tight text-white">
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
        <div className="flex min-w-0 items-center justify-center px-1 py-2 sm:px-6 sm:py-6 lg:px-10 lg:py-8">
          <div className="w-full max-w-[420px] min-w-0">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#18181B] sm:text-[28px]">{title}</h1>
              <p className="mt-1 text-xs leading-5 text-[#71717A] sm:mt-1.5 sm:text-sm sm:leading-6">{subtitle}</p>
            </div>
            <div className="crestt-auth-clerk mt-5 w-full min-w-0 sm:mt-6">{children}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
