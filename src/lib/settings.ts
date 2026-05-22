import { paymentConfig } from "@/lib/payment-config";
import { createClient } from "@/lib/supabase/server";
import type { PromoCode, PromoPopup, SiteSettings } from "@/types/store";

const defaults: SiteSettings = {
  logoUrl: "",
  brandText: "Tiva Digital Mart",
  siteUrl: paymentConfig.siteUrl,
  adminWhatsApp: paymentConfig.adminWhatsApp,
  qrisImageUrl: paymentConfig.qrisImageUrl,
  bankName: paymentConfig.bankName,
  accountNumber: paymentConfig.accountNumber,
  accountName: paymentConfig.accountName,
  ewalletName: paymentConfig.ewalletName,
  ewalletNumber: paymentConfig.ewalletNumber,
};

const keyMap: Record<string, keyof SiteSettings> = {
  logo_url: "logoUrl",
  brand_text: "brandText",
  site_url: "siteUrl",
  admin_whatsapp: "adminWhatsApp",
  qris_image_url: "qrisImageUrl",
  bank_name: "bankName",
  account_number: "accountNumber",
  account_name: "accountName",
  ewallet_name: "ewalletName",
  ewallet_number: "ewalletNumber",
};

export async function getSiteSettings() {
  const supabase = await createClient();
  const { data } = await supabase.from("site_settings").select("key,value");
  const settings = { ...defaults };
  for (const row of data ?? []) {
    const mappedKey = keyMap[row.key];
    if (mappedKey) settings[mappedKey] = row.value ?? "";
  }
  return settings;
}

export async function getActivePromoPopup() {
  const supabase = await createClient();
  const now = new Date().toISOString();
  const { data } = await supabase
    .from("promo_popups")
    .select("*")
    .eq("is_active", true)
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gte.${now}`)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data as PromoPopup | null;
}

export async function getActivePromoCode(code: string) {
  const supabase = await createClient();
  const now = new Date().toISOString();
  const { data } = await supabase
    .from("promo_codes")
    .select("*")
    .eq("code", code.trim().toUpperCase())
    .eq("is_active", true)
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gte.${now}`)
    .maybeSingle();
  return data as PromoCode | null;
}

export function calculatePromoDiscount(promo: PromoCode | null, subtotal: number) {
  if (!promo) return 0;
  if (promo.discount_type === "percent") return Math.floor(subtotal * Math.min(promo.discount_value, 100) / 100);
  return Math.min(promo.discount_value, subtotal);
}
