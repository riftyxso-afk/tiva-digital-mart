import { query, queryOne, toIsoString, toNullableIsoString } from "@/lib/db";
import { paymentConfig } from "@/lib/payment-config";
import type { PromoCode, PromoPopup, SiteSettings } from "@/types/store";

const defaults: SiteSettings = {
  logoUrl: "",
  brandText: "Crestt Digital",
  siteUrl: paymentConfig.siteUrl,
  adminWhatsApp: paymentConfig.adminWhatsApp,
  qrisImageUrl: paymentConfig.qrisImageUrl,
  bankName: paymentConfig.bankName,
  accountNumber: paymentConfig.accountNumber,
  accountName: paymentConfig.accountName,
  ewalletName: paymentConfig.ewalletName,
  ewalletNumber: paymentConfig.ewalletNumber,
  gopayNumber: paymentConfig.gopayNumber,
  gopayName: paymentConfig.gopayName,
  shopeepayNumber: paymentConfig.shopeepayNumber,
  shopeepayName: paymentConfig.shopeepayName,
  danaNumber: paymentConfig.danaNumber,
  danaName: paymentConfig.danaName,
  ovoNumber: paymentConfig.ovoNumber,
  ovoName: paymentConfig.ovoName,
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
  gopay_number: "gopayNumber",
  gopay_name: "gopayName",
  shopeepay_number: "shopeepayNumber",
  shopeepay_name: "shopeepayName",
  dana_number: "danaNumber",
  dana_name: "danaName",
  ovo_number: "ovoNumber",
  ovo_name: "ovoName",
};

function mapPopup(row: Record<string, unknown>): PromoPopup {
  return {
    id: String(row.id),
    title: String(row.title),
    body: row.body ? String(row.body) : null,
    image_url: row.image_url ? String(row.image_url) : null,
    cta_label: row.cta_label ? String(row.cta_label) : null,
    cta_url: row.cta_url ? String(row.cta_url) : null,
    popup_type: row.popup_type === "announcement" ? "announcement" : "promo",
    highlight_text: row.highlight_text ? String(row.highlight_text) : null,
    cta_prefix: row.cta_prefix ? String(row.cta_prefix) : null,
    display_mode: row.display_mode === "poster" ? "poster" : "card",
    is_active: Boolean(row.is_active),
    starts_at: toNullableIsoString(row.starts_at),
    ends_at: toNullableIsoString(row.ends_at),
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

function mapPromoCode(row: Record<string, unknown>): PromoCode {
  return {
    id: String(row.id),
    code: String(row.code),
    description: row.description ? String(row.description) : null,
    discount_type: row.discount_type === "fixed" ? "fixed" : "percent",
    discount_value: Number(row.discount_value ?? 0),
    requires_share_proof: Boolean(row.requires_share_proof),
    is_active: Boolean(row.is_active),
    starts_at: toNullableIsoString(row.starts_at),
    ends_at: toNullableIsoString(row.ends_at),
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const rows = await query<{ key: string; value: string | null }>(
    `select key, value from site_settings`,
  );
  const settings = { ...defaults };
  for (const row of rows) {
    const mappedKey = keyMap[row.key];
    if (mappedKey && row.value !== null) {
      settings[mappedKey] = row.value;
    }
  }
  return settings;
}

/**
 * Settings safe to send to the browser: phone numbers, e-wallet numbers and bank account numbers are
 * blanked so they never appear in page HTML or client payloads. Payments are QRIS-only.
 */
export function toPublicSettings(settings: SiteSettings): SiteSettings {
  return {
    ...settings,
    adminWhatsApp: "",
    accountNumber: "",
    ewalletNumber: "",
    gopayNumber: "",
    shopeepayNumber: "",
    danaNumber: "",
    ovoNumber: "",
  };
}

export async function getActivePromoPopup(): Promise<PromoPopup | null> {
  const row = await queryOne<Record<string, unknown>>(
    `select *
     from promo_popups
     where is_active = true
       and (starts_at is null or starts_at <= now())
       and (ends_at is null or ends_at >= now())
     order by created_at desc
     limit 1`,
  );
  return row ? mapPopup(row) : null;
}

export async function getActivePromoCode(code: string): Promise<PromoCode | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  const row = await queryOne<Record<string, unknown>>(
    `select *
     from promo_codes
     where code = $1
       and is_active = true
       and (starts_at is null or starts_at <= now())
       and (ends_at is null or ends_at >= now())
     limit 1`,
    [normalized],
  );
  return row ? mapPromoCode(row) : null;
}

export function calculatePromoDiscount(promo: PromoCode | null, subtotal: number) {
  if (!promo) return 0;
  if (promo.discount_type === "percent") {
    return Math.floor((subtotal * Math.min(promo.discount_value, 100)) / 100);
  }
  return Math.min(promo.discount_value, subtotal);
}
