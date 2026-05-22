import { createClient } from "@/lib/supabase/server";
import type { Product } from "@/types/store";

export async function getRecommendedProducts(input?: { productId?: string; categoryId?: string | null; limit?: number }) {
  const supabase = await createClient();
  let query = supabase.from("products").select("*, categories(*)").eq("is_active", true);
  if (input?.categoryId) query = query.eq("category_id", input.categoryId);
  if (input?.productId) query = query.neq("id", input.productId);
  const { data } = await query.order("created_at", { ascending: false }).limit(input?.limit ?? 4);
  return (data ?? []) as Product[];
}
