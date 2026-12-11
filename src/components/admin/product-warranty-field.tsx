"use client";

import { useState } from "react";
import { ShieldCheck, ShieldOff } from "lucide-react";

const WARRANTY_PRESETS = ["Garansi 3 Hari", "Garansi 7 Hari", "Garansi 14 Hari", "Garansi 30 Hari"];

export function ProductWarrantyField({
  initialHasWarranty = false,
  initialWarrantyText = "",
  hasWarranty: controlledHasWarranty,
  warrantyText: controlledWarrantyText,
  onChange,
}: {
  initialHasWarranty?: boolean;
  initialWarrantyText?: string;
  hasWarranty?: boolean;
  warrantyText?: string;
  onChange?: (next: { has_warranty: boolean; warranty_text: string }) => void;
}) {
  const isControlled = controlledHasWarranty !== undefined;
  const [internalHas, setInternalHas] = useState(initialHasWarranty);
  const [internalText, setInternalText] = useState(initialWarrantyText);

  const hasWarranty = isControlled ? controlledHasWarranty : internalHas;
  const warrantyText = isControlled ? (controlledWarrantyText ?? "") : internalText;

  function setState(nextHas: boolean, nextText: string) {
    if (!isControlled) {
      setInternalHas(nextHas);
      setInternalText(nextText);
    }
    onChange?.({ has_warranty: nextHas, warranty_text: nextText });
  }

  return (
    <div className="space-y-2 rounded-[14px] border border-[#E8EBF1] bg-[#F7F8FB] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#71717A]">Status Garansi Produk</span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
            hasWarranty ? "bg-[#ECFDF5] text-[#15803D]" : "bg-[#FEF3C7] text-[#B45309]"
          }`}
        >
          {hasWarranty ? <ShieldCheck size={11} /> : <ShieldOff size={11} />}
          <span>{hasWarranty ? "Bergaransi" : "Non-Garansi"}</span>
        </span>
      </div>

      <input type="hidden" name="has_warranty" value={hasWarranty ? "true" : "false"} />
      {!hasWarranty && <input type="hidden" name="warranty_text" value="" />}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setState(false, "")}
          className={`pressable flex h-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors ${
            !hasWarranty
              ? "border-[#F59E0B] bg-[#FFFBEB] text-[#B45309] shadow-2xs"
              : "border-[#E8EBF1] bg-white text-[#64748B] hover:border-[#CBD5E1]"
          }`}
        >
          <ShieldOff size={13} />
          <span>Non-Garansi</span>
        </button>

        <button
          type="button"
          onClick={() => setState(true, warrantyText || "Garansi 7 Hari")}
          className={`pressable flex h-9 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-colors ${
            hasWarranty
              ? "border-[#16A34A] bg-[#ECFDF5] text-[#15803D] shadow-2xs"
              : "border-[#E8EBF1] bg-white text-[#64748B] hover:border-[#CBD5E1]"
          }`}
        >
          <ShieldCheck size={13} />
          <span>Ada Garansi</span>
        </button>
      </div>

      {hasWarranty ? (
        <div className="space-y-2 pt-0.5">
          <input
            name="warranty_text"
            value={warrantyText}
            onChange={(e) => setState(true, e.target.value)}
            placeholder="Contoh: Garansi 7 Hari / Full Replace 30 Hari"
            className="input h-9 rounded-xl bg-white text-xs"
          />
          <div className="flex flex-wrap gap-1.5">
            {WARRANTY_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setState(true, preset)}
                className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
                  warrantyText === preset
                    ? "border-[#16A34A] bg-[#ECFDF5] text-[#15803D]"
                    : "border-[#E2E6EE] bg-white text-[#64748B] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1]"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <p className="text-[11px] leading-4 text-[#71717A]">
          Pembeli akan melihat label <b className="text-[#B45309]">Non-Garansi (No Warranty)</b> secara jelas di kartu &amp; halaman produk.
        </p>
      )}
    </div>
  );
}
