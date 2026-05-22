import { NextResponse } from "next/server";
import { validateRedeemToken } from "@/lib/redeem";

export async function POST(request: Request) {
  const { token } = await request.json() as { token?: string };
  if (!token) return NextResponse.json({ ok: false, error: "Token wajib diisi" }, { status: 400 });
  const result = await validateRedeemToken(token);
  if (!result.ok) return NextResponse.json(result, { status: 400 });
  return NextResponse.json({ ok: true, order_number: result.token.orders?.order_number, customer_name: result.token.customer_name });
}
