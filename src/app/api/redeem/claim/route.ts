import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { markTokenAsUsed, validateRedeemToken } from "@/lib/redeem";

type RedeemProduct = {
  id: string;
  name: string;
  product_type: string;
  digital_file_link: string | null;
  digital_file_url: string | null;
  digital_delivery_note: string | null;
};

export async function POST(request: Request) {
  const { token } = await request.json() as { token?: string };
  if (!token) return NextResponse.json({ ok: false, error: "Token wajib diisi" }, { status: 400 });

  const validated = await validateRedeemToken(token);
  if (!validated.ok) return NextResponse.json(validated, { status: 400 });

  const supabase = await createClient();
  const { data: order } = await supabase
    .from("orders")
    .select("order_number, order_items(product_id, products(id, name, product_type, digital_file_link, digital_file_url, digital_delivery_note))")
    .eq("id", validated.token.order_id)
    .single();

  const products = (order?.order_items ?? [])
    .flatMap((item: { products: RedeemProduct | RedeemProduct[] | null }) => Array.isArray(item.products) ? item.products : item.products ? [item.products] : [])
    .filter((product: RedeemProduct) => product.product_type === "digital");

  if (!products.length) return NextResponse.json({ ok: false, error: "Order tidak memiliki produk digital." }, { status: 400 });

  await supabase.from("redeem_access_logs").insert({
    token_id: validated.token.id,
    order_id: validated.token.order_id,
    customer_phone: validated.token.customer_phone,
    customer_email: validated.token.customer_email,
    ip_address: request.headers.get("x-forwarded-for")?.split(",")[0] ?? null,
    user_agent: request.headers.get("user-agent"),
  });
  await markTokenAsUsed(validated.token.id);

  return NextResponse.json({
    ok: true,
    order_number: order?.order_number,
    products: products.map((product) => ({
      name: product.name,
      digital_file_url: product.digital_file_url || product.digital_file_link,
      digital_delivery_note: product.digital_delivery_note,
    })),
  });
}
