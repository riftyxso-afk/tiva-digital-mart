"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const settingKeys = ["logo_url", "brand_text", "site_url", "admin_whatsapp", "qris_image_url", "bank_name", "account_number", "account_name", "ewallet_name", "ewallet_number"];
const nullableString = (value: FormDataEntryValue | null) => value ? String(value) : null;
const MAX_PROOF_SIZE = 5 * 1024 * 1024;

async function requireAdmin() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Admin belum login.");
  return { supabase, userId: data.user.id };
}

function safeStorageName(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const base = fileName.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "proof";
  return `${Date.now()}-${crypto.randomUUID()}-${base}.${extension}`;
}

export async function updateSiteSettingsAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const rows = settingKeys.map((key) => ({ key, value: String(formData.get(key) ?? ""), updated_at: new Date().toISOString() }));
  const { error } = await supabase.from("site_settings").upsert(rows);
  if (error) throw new Error(error.message);
  revalidatePath("/");
  revalidatePath("/admin/settings");
  revalidatePath("/admin/payments");
}

export async function upsertPromoPopupAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = nullableString(formData.get("id"));
  const payload = {
    title: String(formData.get("title") ?? ""),
    body: nullableString(formData.get("body")),
    image_url: nullableString(formData.get("image_url")),
    cta_label: nullableString(formData.get("cta_label")),
    cta_url: nullableString(formData.get("cta_url")),
    is_active: formData.get("is_active") === "on",
    starts_at: nullableString(formData.get("starts_at")),
    ends_at: nullableString(formData.get("ends_at")),
    updated_at: new Date().toISOString(),
  };
  const result = id ? await supabase.from("promo_popups").update(payload).eq("id", id) : await supabase.from("promo_popups").insert(payload);
  if (result.error) throw new Error(result.error.message);
  revalidatePath("/");
  revalidatePath("/admin/promo-popups");
}

export async function deletePromoPopupAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("promo_popups").delete().eq("id", String(formData.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/promo-popups");
}

export async function upsertPromoCodeAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = nullableString(formData.get("id"));
  const payload = {
    code: String(formData.get("code") ?? "").trim().toUpperCase(),
    description: nullableString(formData.get("description")),
    discount_type: String(formData.get("discount_type") ?? "percent"),
    discount_value: Number(formData.get("discount_value") ?? 0),
    requires_share_proof: formData.get("requires_share_proof") === "on",
    is_active: formData.get("is_active") === "on",
    starts_at: nullableString(formData.get("starts_at")),
    ends_at: nullableString(formData.get("ends_at")),
    updated_at: new Date().toISOString(),
  };
  const result = id ? await supabase.from("promo_codes").update(payload).eq("id", id) : await supabase.from("promo_codes").insert(payload);
  if (result.error) throw new Error(result.error.message);
  revalidatePath("/admin/promo-codes");
}

export async function deletePromoCodeAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("promo_codes").delete().eq("id", String(formData.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/promo-codes");
}

export async function updateShareProofStatusAction(formData: FormData) {
  const { supabase, userId } = await requireAdmin();
  const status = String(formData.get("status"));
  if (!["approved", "rejected"].includes(status)) throw new Error("Status proof tidak valid.");
  const { error } = await supabase.from("share_proofs").update({ status, approved_by: userId, approved_at: new Date().toISOString() }).eq("id", String(formData.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/admin/promo-codes");
}

export async function createShareProof(supabase: Awaited<ReturnType<typeof createClient>>, input: { file: File; promoCode: string; customerPhone: string; customerEmail: string | null; proofText: string | null }) {
  if (!input.file.type.startsWith("image/")) throw new Error("Bukti share harus berupa gambar.");
  if (input.file.size > MAX_PROOF_SIZE) throw new Error("Ukuran bukti share maksimal 5 MB.");
  const path = `share-proofs/${safeStorageName(input.file.name)}`;
  const { error: uploadError } = await supabase.storage.from("share-proofs").upload(path, input.file, { contentType: input.file.type, upsert: false });
  if (uploadError) throw new Error(uploadError.message);
  const { data } = supabase.storage.from("share-proofs").getPublicUrl(path);
  const { data: proof, error } = await supabase.from("share_proofs").insert({ customer_phone: input.customerPhone, customer_email: input.customerEmail, promo_code: input.promoCode, proof_image_url: data.publicUrl, proof_text: input.proofText, status: "pending" }).select().single();
  if (error) throw new Error(error.message);
  return proof as { id: string; proof_image_url: string };
}
