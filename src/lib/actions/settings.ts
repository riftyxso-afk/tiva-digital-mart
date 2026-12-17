"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { isUuid, query, queryOne, toIsoString, toNullableIsoString, withTransaction } from "@/lib/db";
import { imageFileToDataUrl } from "@/lib/image";
import type { PromoCode, PromoPopup } from "@/types/store";

const settingKeys = [
  "logo_url",
  "brand_text",
  "site_url",
  "admin_whatsapp",
  "qris_image_url",
  "bank_name",
  "account_number",
  "account_name",
  "ewallet_name",
  "ewallet_number",
  "gopay_number",
  "gopay_name",
  "shopeepay_number",
  "shopeepay_name",
  "dana_number",
  "dana_name",
  "ovo_number",
  "ovo_name",
];

const nullableString = (value: FormDataEntryValue | null) => {
  if (!value) return null;
  const trimmed = String(value).trim();
  return trimmed || null;
};

export async function updateSiteSettingsAction(formData: FormData) {
  await requireAdmin();

  const qrisFile = formData.get("qris_image_file");
  let uploadedQrisUrl: string | null = null;
  if (qrisFile instanceof File && qrisFile.size > 0) {
    uploadedQrisUrl = await imageFileToDataUrl(qrisFile, 2 * 1024 * 1024);
  }

  await withTransaction(async (client) => {
    for (const key of settingKeys) {
      const value =
        key === "qris_image_url" && uploadedQrisUrl
          ? uploadedQrisUrl
          : String(formData.get(key) ?? "");
      await client.query(
        `insert into site_settings (key, value, updated_at)
         values ($1, $2, now())
         on conflict (key) do update set value = excluded.value, updated_at = now()`,
        [key, value],
      );
    }
  });

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/admin/settings");
  revalidatePath("/admin/promo-codes");
  revalidatePath("/admin/payments");
}

function mapPopupRow(row: Record<string, unknown>): PromoPopup {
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

export async function upsertPromoPopupAction(
  formData: FormData,
): Promise<{ ok: true; popup: PromoPopup }> {
  await requireAdmin();
  const id = nullableString(formData.get("id"));
  const title = String(formData.get("title") ?? "").trim();
  if (!title) throw new Error("Judul popup wajib diisi.");

  const imageFile = formData.get("image_file");
  const removeImage = formData.get("remove_image") === "on";
  let imageUrl = nullableString(formData.get("image_url"));

  if (removeImage) {
    imageUrl = null;
  } else if (imageFile instanceof File && imageFile.size > 0) {
    imageUrl = await imageFileToDataUrl(imageFile, 3 * 1024 * 1024);
  } else if (isUuid(id) && !imageUrl) {
    const existing = await queryOne<{ image_url: string | null }>(
      `select image_url from promo_popups where id = $1`,
      [id],
    );
    imageUrl = existing?.image_url ?? null;
  }

  const popupType = String(formData.get("popup_type") ?? "promo") === "announcement" ? "announcement" : "promo";
  const displayMode = String(formData.get("display_mode") ?? "card") === "poster" ? "poster" : "card";
  const isActive = formData.get("is_active") === "on" || formData.get("is_active") === "true";

  const values = [
    title,
    nullableString(formData.get("body")),
    imageUrl,
    nullableString(formData.get("cta_label")),
    nullableString(formData.get("cta_url")),
    popupType,
    nullableString(formData.get("highlight_text")),
    nullableString(formData.get("cta_prefix")),
    displayMode,
    isActive,
    nullableString(formData.get("starts_at")),
    nullableString(formData.get("ends_at")),
  ];

  const row = isUuid(id)
    ? await queryOne<Record<string, unknown>>(
        `update promo_popups
         set title = $1, body = $2, image_url = $3, cta_label = $4,
             cta_url = $5, popup_type = $6, highlight_text = $7, cta_prefix = $8,
             display_mode = $9, is_active = $10, starts_at = $11, ends_at = $12,
             updated_at = now()
         where id = $13
         returning *`,
        [...values, id],
      )
    : await queryOne<Record<string, unknown>>(
        `insert into promo_popups (
           title, body, image_url, cta_label, cta_url,
           popup_type, highlight_text, cta_prefix, display_mode,
           is_active, starts_at, ends_at
         ) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
         returning *`,
        values,
      );

  if (!row) throw new Error("Gagal menyimpan popup.");

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/admin/promo-popups");
  revalidatePath("/admin/promo-codes");
  return { ok: true, popup: mapPopupRow(row) };
}

export async function togglePromoPopupActiveAction(
  id: string,
  isActive: boolean,
): Promise<{ ok: true; popup: PromoPopup }> {
  await requireAdmin();
  if (!isUuid(id)) throw new Error("ID popup tidak valid.");

  const row = await queryOne<Record<string, unknown>>(
    `update promo_popups
     set is_active = $1, updated_at = now()
     where id = $2
     returning *`,
    [isActive, id],
  );
  if (!row) throw new Error("Popup tidak ditemukan.");

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/admin/promo-popups");
  revalidatePath("/admin/promo-codes");
  return { ok: true, popup: mapPopupRow(row) };
}

export async function deletePromoPopupAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!isUuid(id)) throw new Error("ID popup tidak valid.");
  await query(`delete from promo_popups where id = $1`, [id]);
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/admin/promo-popups");
  revalidatePath("/admin/promo-codes");
}

export async function upsertPromoCodeAction(
  formData: FormData,
): Promise<{ ok: true; promo: PromoCode }> {
  await requireAdmin();
  const id = nullableString(formData.get("id"));
  const code = String(formData.get("code") ?? "").trim().toUpperCase();
  if (!code) throw new Error("Kode promo wajib diisi.");

  const values = [
    code,
    nullableString(formData.get("description")),
    String(formData.get("discount_type") ?? "percent") === "fixed" ? "fixed" : "percent",
    Number(formData.get("discount_value") ?? 0),
    formData.get("requires_share_proof") === "on",
    formData.get("is_active") === "on",
    nullableString(formData.get("starts_at")),
    nullableString(formData.get("ends_at")),
  ];

  const row = isUuid(id)
    ? await queryOne<Record<string, unknown>>(
        `update promo_codes
         set code = $1, description = $2, discount_type = $3, discount_value = $4,
             requires_share_proof = $5, is_active = $6, starts_at = $7, ends_at = $8
         where id = $9
         returning *`,
        [...values, id],
      )
    : await queryOne<Record<string, unknown>>(
        `insert into promo_codes (
           code, description, discount_type, discount_value,
           requires_share_proof, is_active, starts_at, ends_at
         ) values ($1, $2, $3, $4, $5, $6, $7, $8)
         returning *`,
        values,
      );

  if (!row) throw new Error("Gagal menyimpan kode promo.");

  revalidatePath("/admin/promo-codes");
  revalidatePath("/admin");

  return {
    ok: true,
    promo: {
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
    },
  };
}

export async function deletePromoCodeAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!isUuid(id)) throw new Error("ID promo tidak valid.");
  await query(`delete from promo_codes where id = $1`, [id]);
  revalidatePath("/admin/promo-codes");
  revalidatePath("/admin");
}

export async function updateShareProofStatusAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!isUuid(id)) throw new Error("ID proof tidak valid.");
  if (!["approved", "rejected"].includes(status)) {
    throw new Error("Status proof tidak valid.");
  }

  await query(
    `update share_proofs
     set status = $1, approved_by = $2, approved_at = now()
     where id = $3`,
    [status, admin.userId, id],
  );
  revalidatePath("/admin/promo-codes");
}

export async function updateIntegrationSecretsAction(formData: FormData): Promise<{ ok: true }> {
  await requireAdmin();

  const updates: [string, string][] = [];
  const geminiKey = String(formData.get("gemini_api_key") ?? "").trim();
  const geminiModel = String(formData.get("gemini_model") ?? "").trim();
  const supplierKey = String(formData.get("supplier_api_key") ?? "").trim();
  const supplierBaseUrl = String(formData.get("supplier_base_url") ?? "").trim();
  const kqrisKey = String(formData.get("kqris_api_key") ?? "").trim();
  const kqrisWebhookSecret = String(formData.get("kqris_webhook_secret") ?? "").trim();
  const kqrisProvider = String(formData.get("kqris_provider") ?? "").trim();

  if (geminiKey) updates.push(["gemini_api_key", geminiKey]);
  if (geminiModel) updates.push(["gemini_model", geminiModel]);
  if (supplierKey) updates.push(["supplier_api_key", supplierKey]);
  if (supplierBaseUrl) updates.push(["supplier_base_url", supplierBaseUrl]);
  if (kqrisKey) updates.push(["kqris_api_key", kqrisKey]);
  if (kqrisWebhookSecret) updates.push(["kqris_webhook_secret", kqrisWebhookSecret]);
  if (kqrisProvider) {
    if (!/^[a-z_]+(:[a-z0-9_-]{1,64})?$/.test(kqrisProvider)) {
      throw new Error("Format provider KQRIS tidak valid. Contoh: gopay:default atau shopee:toko-a.");
    }
    updates.push(["kqris_provider", kqrisProvider]);
  }

  if (updates.length > 0) {
    await withTransaction(async (client) => {
      for (const [key, value] of updates) {
        await client.query(
          `insert into site_settings (key, value, updated_at)
           values ($1, $2, now())
           on conflict (key) do update set value = excluded.value, updated_at = now()`,
          [key, value],
        );
      }
    });
  }

  revalidatePath("/admin/settings");
  revalidatePath("/admin/supplier");
  revalidatePath("/admin/live-chat");
  return { ok: true };
}
