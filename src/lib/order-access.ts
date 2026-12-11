import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { getCurrentSession, getOptionalUserId } from "@/lib/auth";
import { isUuid } from "@/lib/db";

const COOKIE_NAME = "crestt_order_access";
const MAX_IDS = 12;
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function getSigningSecret(): string {
  const secret =
    process.env.ORDER_SIGNING_SECRET ||
    process.env.CLERK_SECRET_KEY ||
    process.env.DATABASE_URL;
  if (!secret) {
    throw new Error("Server signing secret is not configured.");
  }
  return `crestt-order-access-v1:${secret}`;
}

function signPayload(payload: string): string {
  return createHmac("sha256", getSigningSecret()).update(payload).digest("base64url");
}

function encodeIds(ids: string[]): string {
  const clean = Array.from(new Set(ids.filter(isUuid))).slice(-MAX_IDS);
  const payload = clean.join(",");
  const sig = signPayload(payload);
  return `${payload}.${sig}`;
}

function decodeIds(raw: string | undefined): string[] {
  if (!raw) return [];
  const lastDot = raw.lastIndexOf(".");
  if (lastDot <= 0) return [];
  const payload = raw.slice(0, lastDot);
  const providedSig = raw.slice(lastDot + 1);
  if (!payload || !providedSig) return [];

  const expectedSig = signPayload(payload);
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return [];
  }

  return payload.split(",").filter(isUuid);
}

export async function getAuthorizedOrderIdsFromCookie(): Promise<string[]> {
  try {
    const store = await cookies();
    return decodeIds(store.get(COOKIE_NAME)?.value);
  } catch {
    return [];
  }
}

export async function grantOrderAccessCookie(orderId: string): Promise<void> {
  if (!isUuid(orderId)) return;
  try {
    const store = await cookies();
    const existing = decodeIds(store.get(COOKIE_NAME)?.value);
    const value = encodeIds([...existing, orderId]);
    store.set(COOKIE_NAME, value, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: COOKIE_MAX_AGE,
    });
  } catch {
    // Ignore if invoked outside a mutable response context
  }
}

export async function canAccessOrderSecrets(order: {
  id: string;
  user_id?: string | null;
}): Promise<boolean> {
  const cookieIds = await getAuthorizedOrderIdsFromCookie();
  if (cookieIds.includes(order.id)) return true;

  const userId = await getOptionalUserId();
  if (userId && order.user_id && userId === order.user_id) {
    return true;
  }

  if (userId) {
    const session = await getCurrentSession();
    if (session?.isAdmin) return true;
  }

  return false;
}

export function normalizePhoneForMatch(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("62")) return `0${digits.slice(2)}`;
  return digits;
}

export function safeTextEqual(a: string, b: string): boolean {
  const left = Buffer.from(a.trim().toLowerCase());
  const right = Buffer.from(b.trim().toLowerCase());
  if (left.length === 0 || left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}
