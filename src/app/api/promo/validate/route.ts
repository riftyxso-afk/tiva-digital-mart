import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getActivePromoCode } from "@/lib/settings";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`promo-validate:${ip}`, 20, 5 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: `Terlalu banyak percobaan. Coba lagi dalam ${rl.retryAfterSec} detik.` },
      { status: 429 },
    );
  }

  const { code } = (await request.json().catch(() => ({}))) as { code?: string };
  if (!code || !code.trim()) {
    return NextResponse.json({ ok: false, promo: null });
  }
  const promo = await getActivePromoCode(code);
  if (!promo) {
    return NextResponse.json({ ok: false, error: "Kode promo tidak ditemukan atau tidak aktif." }, { status: 404 });
  }
  return NextResponse.json({ ok: true, promo });
}
