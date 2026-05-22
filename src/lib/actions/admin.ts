"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createRedeemTokenForOrder } from "@/lib/redeem";
import { createClient } from "@/lib/supabase/server";
import { categorySchema, productSchema } from "@/lib/validations";

const nullableNumber = (value: unknown) => value === "" || value == null ? null : Number(value);
const nullableString = (value: unknown) => value === "" || value == null ? null : String(value);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function safeStorageName(fileName: string) {
  const extension = fileName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const base = fileName.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "product";
  return `${Date.now()}-${crypto.randomUUID()}-${base}.${extension}`;
}

export async function loginAction(formData: FormData) {
  const supabase = await createClient();
  const email = String(formData.get("email"));
  const password = String(formData.get("password"));
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  redirect("/admin");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function upsertProductAction(formData: FormData) {
  const parsed = productSchema.safeParse({
    ...Object.fromEntries(formData.entries()),
    is_active: formData.get("is_active") === "on",
  });
  if (!parsed.success) throw new Error("Data produk belum valid.");
  const supabase = await createClient();
  const id = formData.get("id")?.toString();
  const imageFile = formData.get("image_file");
  let imageUrl = nullableString(parsed.data.image_url);

  if (imageFile instanceof File && imageFile.size > 0) {
    if (!imageFile.type.startsWith("image/")) throw new Error("File harus berupa gambar.");
    if (imageFile.size > MAX_IMAGE_SIZE) throw new Error("Ukuran gambar maksimal 5 MB.");

    const path = `products/${safeStorageName(imageFile.name)}`;
    const { error: uploadError } = await supabase.storage.from("product-images").upload(path, imageFile, {
      contentType: imageFile.type,
      upsert: false,
    });
    if (uploadError) throw new Error(uploadError.message);

    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    imageUrl = data.publicUrl;
  }

  const payload = {
    ...parsed.data,
    compare_at_price: nullableNumber(parsed.data.compare_at_price),
    cost_price: nullableNumber(parsed.data.cost_price),
    weight: nullableNumber(parsed.data.weight),
    image_url: imageUrl,
    badge: nullableString(parsed.data.badge),
    supplier_link: nullableString(parsed.data.supplier_link),
    digital_file_link: nullableString(parsed.data.digital_file_link),
    digital_delivery_note: nullableString(parsed.data.digital_delivery_note),
    benefits: parsed.data.benefits?.split("\n").map((item) => item.trim()).filter(Boolean) ?? [],
  };
  const result = id ? await supabase.from("products").update(payload).eq("id", id) : await supabase.from("products").insert(payload);
  if (result.error) throw new Error(result.error.message);
  revalidatePath("/admin/products");
  redirect("/admin/products");
}

export async function deleteProductAction(formData: FormData) {
  const supabase = await createClient();
  await supabase.from("products").delete().eq("id", String(formData.get("id")));
  revalidatePath("/admin/products");
}

export async function toggleProductAction(formData: FormData) {
  const supabase = await createClient();
  await supabase.from("products").update({ is_active: formData.get("is_active") !== "true" }).eq("id", String(formData.get("id")));
  revalidatePath("/admin/products");
}

export async function upsertCategoryAction(formData: FormData) {
  const parsed = categorySchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) throw new Error("Data kategori belum valid.");
  const supabase = await createClient();
  const id = formData.get("id")?.toString();
  const payload = { ...parsed.data, description: parsed.data.description || null };
  const result = id ? await supabase.from("categories").update(payload).eq("id", id) : await supabase.from("categories").insert(payload);
  if (result.error) throw new Error(result.error.message);
  revalidatePath("/admin/categories");
}

export async function deleteCategoryAction(formData: FormData) {
  const supabase = await createClient();
  await supabase.from("categories").delete().eq("id", String(formData.get("id")));
  revalidatePath("/admin/categories");
}

export async function updateOrderAction(formData: FormData) {
  const supabase = await createClient();
  await supabase.from("orders").update({
    payment_status: String(formData.get("payment_status")),
    order_status: String(formData.get("order_status")),
    tracking_number: nullableString(formData.get("tracking_number")),
  }).eq("id", String(formData.get("id")));
  revalidatePath("/admin/orders");
}

export async function approvePaymentAction(formData: FormData) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error("Admin belum login.");
  const orderId = String(formData.get("id"));
  const now = new Date().toISOString();
  const { error } = await supabase.from("orders").update({
    payment_status: "paid",
    order_status: "approved",
    approved_by: userData.user.id,
    approved_at: now,
  }).eq("id", orderId);
  if (error) throw new Error(error.message);
  await createRedeemTokenForOrder(orderId);
  revalidatePath("/admin/orders");
  revalidatePath(`/order/${orderId}`);
}

export async function rejectPaymentAction(formData: FormData) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error("Admin belum login.");
  const orderId = String(formData.get("id"));
  const { error } = await supabase.from("orders").update({
    payment_status: "rejected",
    order_status: "payment_rejected",
  }).eq("id", orderId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/orders");
  revalidatePath(`/order/${orderId}`);
}
