import { createHmac, timingSafeEqual } from "crypto";
import { queryOne } from "@/lib/db";

// Karuhun QRIS (https://kqris.web.id) — dynamic QRIS gateway on top of the merchant's own static QRIS.
// Contract: https://kqris.web.id/openapi.json

const DEFAULT_BASE_URL = "https://kqris.web.id";
const REQUEST_TIMEOUT_MS = 15_000;

export type KqrisConfig = {
  baseUrl: string;
  apiKey: string;
  webhookSecret: string | null;
  provider: string | null;
};

export type KqrisTransaction = {
  id: string;
  token: string;
  payment_type: "qris" | "bank_transfer";
  payment_link?: string;
  qris_url?: string | null;
  qris_string?: string | null;
  amount: number;
  requested_amount: number;
  unique_code: number;
  creation_fee?: number;
  balance_remaining?: number;
  expires_at?: string;
  expires_in_seconds?: number;
  idempotent_replay?: boolean;
  provider: string;
  label?: string;
  provider_selector?: string;
};

export type KqrisPaymentCheck = {
  success: boolean;
  paid: boolean;
  status?: "pending" | "success" | "expired";
  transaction?: Record<string, unknown> | null;
};

export type KqrisWebhookPayload = {
  event: string;
  token: string;
  status: string;
  amount: number;
  unique_code?: number;
  total_amount: number;
  description?: string | null;
  issuer?: string | null;
  transaction_id?: string | null;
  paid_at?: string;
  created_at?: string;
};

export class KqrisError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "KqrisError";
    this.status = status;
  }
}

function cleanSecret(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed !== "[SENSITIVE]" ? trimmed : null;
}

async function getSetting(key: string): Promise<string | null> {
  try {
    const row = await queryOne<{ value: string | null }>(
      `select value from site_settings where key = $1 limit 1`,
      [key],
    );
    return cleanSecret(row?.value);
  } catch {
    return null;
  }
}

/** Env vars win; admin settings (site_settings) are the fallback. Returns null when KQRIS is not set up. */
export async function getKqrisConfig(): Promise<KqrisConfig | null> {
  const [dbKey, dbSecret, dbProvider] = await Promise.all([
    getSetting("kqris_api_key"),
    getSetting("kqris_webhook_secret"),
    getSetting("kqris_provider"),
  ]);

  const apiKey = cleanSecret(process.env.KQRIS_API_KEY) ?? dbKey;
  if (!apiKey) return null;

  return {
    baseUrl: (cleanSecret(process.env.KQRIS_BASE_URL) ?? DEFAULT_BASE_URL).replace(/\/+$/, ""),
    apiKey,
    webhookSecret: cleanSecret(process.env.KQRIS_WEBHOOK_SECRET) ?? dbSecret,
    provider: cleanSecret(process.env.KQRIS_PROVIDER) ?? dbProvider,
  };
}

async function kqrisRequest<T>(
  config: KqrisConfig,
  path: string,
  body: Record<string, unknown>,
  extraHeaders: Record<string, string> = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${config.baseUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "x-api-key": config.apiKey,
        ...extraHeaders,
      },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new KqrisError(
      error instanceof Error && error.name === "TimeoutError"
        ? "KQRIS tidak merespons (timeout)."
        : "Gagal menghubungi KQRIS.",
      504,
    );
  }

  const json = (await response.json().catch(() => null)) as
    | ({ success?: boolean; error?: string } & Record<string, unknown>)
    | null;

  if (!response.ok || !json || json.success === false) {
    const message =
      (json && typeof json.error === "string" && json.error) ||
      (response.status === 402 ? "Saldo kuota KQRIS tidak mencukupi." : `KQRIS error ${response.status}.`);
    throw new KqrisError(message, response.status);
  }

  return json as T;
}

export async function createKqrisTransaction(
  config: KqrisConfig,
  input: { amount: number; description: string; callbackUrl?: string | null; idempotencyKey: string },
): Promise<KqrisTransaction> {
  const body: Record<string, unknown> = {
    amount: Math.round(input.amount),
    description: input.description.slice(0, 500),
  };
  if (config.provider) body.provider = config.provider;
  if (input.callbackUrl) body.callback_url = input.callbackUrl;

  const json = await kqrisRequest<{ data: KqrisTransaction }>(config, "/v1/transaction", body, {
    "Idempotency-Key": input.idempotencyKey,
  });
  if (!json.data?.token || !Number.isFinite(Number(json.data.amount))) {
    throw new KqrisError("Respons KQRIS tidak lengkap.", 502);
  }
  return json.data;
}

export async function checkKqrisPayment(config: KqrisConfig, token: string): Promise<KqrisPaymentCheck> {
  return kqrisRequest<KqrisPaymentCheck>(config, "/v1/payment/check", { token, wait: false });
}

/** Verifies `x-karuhun-signature: sha256=<hex>` = HMAC-SHA256(rawBody, webhook secret). */
export function verifyKqrisSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(rawBody, "utf8").digest("hex")}`;
  const a = Buffer.from(signatureHeader.trim());
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Absolute URL for a QR image; KQRIS may return a path relative to its own host. */
export function resolveKqrisUrl(baseUrl: string, value: string | null | undefined): string | null {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  return `${baseUrl}${value.startsWith("/") ? "" : "/"}${value}`;
}

/** KQRIS only delivers webhooks to public HTTP(S) endpoints, so skip callback_url on local dev hosts. */
export function buildKqrisCallbackUrl(siteUrl: string | null | undefined): string | null {
  if (!siteUrl) return null;
  try {
    const url = new URL(siteUrl);
    const host = url.hostname;
    if (url.protocol !== "https:") return null;
    if (host === "localhost" || host === "127.0.0.1" || host.endsWith(".localhost") || host.endsWith(".test")) {
      return null;
    }
    return `${url.origin}/api/kqris/webhook`;
  } catch {
    return null;
  }
}
