import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { validateRedeemToken } from "@/lib/redeem";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`redeem-validate:${ip}`, 12, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Terlalu banyak percobaan. Coba lagi dalam ${rl.retryAfterSec} detik.` },
      { status: 429 },
    );
  }

  const { token } = (await request.json().catch(() => ({}))) as { token?: string };
  if (!token) return NextResponse.json({ ok: false, error: "Token wajib diisi" }, { status: 400 });
  const result = await validateRedeemToken(token);
  if (!result.ok) return NextResponse.json(result, { status: 400 });
  return NextResponse.json({
    ok: true,
    order_number: result.token.orders?.order_number,
  });
}
