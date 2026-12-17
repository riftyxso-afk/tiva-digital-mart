import { queryOne } from "@/lib/db";
import { SUPPLIER_NAME } from "@/lib/supplier-shared";

// Supplier: aisubs.id botshop API (https://aisubs.id/api/botshop/v1), auth via X-API-Key.
// Limits: 60 requests and 10 purchases per minute. Orders are idempotent per client_order_id.

const DEFAULT_BASE_URL = "https://aisubs.id/api/botshop/v1";
const REQUEST_TIMEOUT_MS = 20_000;

export type SupplierProduct = {
  id: string;
  name: string;
  description: string;
  category: string;
  price_idr: number;
  stock: number;
  availability: "in_stock" | "out_of_stock";
  requires_email: boolean;
  image_url: string | null;
};

export type SupplierBalance = {
  balance_idr: number;
  balance_usd: number | null;
  raw?: Record<string, unknown>;
};

export type SupplierOrderResult = {
  supplierOrderId: string | null;
  status: string;
  deliveredKey: string;
  raw: Record<string, unknown>;
};

export type PricingStrategy = "smart_tier" | "percent" | "fixed";
export type RoundingMode = "nice_900" | "round_1000" | "exact";

function cleanSecret(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed && trimmed !== "[SENSITIVE]" ? trimmed : null;
}

export async function getSupplierConfig(): Promise<{
  baseUrl: string;
  apiKey: string | null;
  source: "env" | "database" | "none";
}> {
  const [dbKeyRow, dbUrlRow] = await Promise.all([
    queryOne<{ value: string | null }>(`select value from site_settings where key = 'aisubs_api_key' limit 1`),
    queryOne<{ value: string | null }>(`select value from site_settings where key = 'aisubs_base_url' limit 1`),
  ]);

  const baseUrl = (
    cleanSecret(dbUrlRow?.value) ||
    cleanSecret(process.env.AISUBS_API_BASE_URL) ||
    DEFAULT_BASE_URL
  ).replace(/\/+$/, "");

  const envKey = cleanSecret(process.env.AISUBS_API_KEY);
  if (envKey) return { baseUrl, apiKey: envKey, source: "env" };
  const dbKey = cleanSecret(dbKeyRow?.value);
  if (dbKey) return { baseUrl, apiKey: dbKey, source: "database" };
  return { baseUrl, apiKey: null, source: "none" };
}

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

/** aisubs answers { ok, data } on success and { ok: false, error: { code, message } } on failure. */
function errorMessage(json: Record<string, unknown>, status: number): string {
  const err = json.error;
  if (err && typeof err === "object") {
    const e = err as Record<string, unknown>;
    return String(e.message ?? e.code ?? `HTTP ${status}`);
  }
  return String(err ?? json.message ?? json.detail ?? `HTTP ${status}`);
}

async function supplierFetch(
  path: string,
  init?: { method?: "GET" | "POST"; body?: Record<string, unknown> },
): Promise<{ ok: true; data: unknown; json: Record<string, unknown> } | { ok: false; error: string; status: number }> {
  const cfg = await getSupplierConfig();
  if (!cfg.apiKey) {
    return {
      ok: false,
      status: 401,
      error: `API Key supplier ${SUPPLIER_NAME} belum diatur. Isi di Admin → Supplier atau env AISUBS_API_KEY.`,
    };
  }

  try {
    const res = await fetch(`${cfg.baseUrl}${path}`, {
      method: init?.method ?? "GET",
      headers: {
        "X-API-Key": cfg.apiKey,
        Accept: "application/json",
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
      },
      body: init?.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const json = asRecord(await res.json().catch(() => ({})));
    if (!res.ok || json.ok === false) {
      return { ok: false, status: res.status, error: errorMessage(json, res.status) };
    }
    return { ok: true, data: json.data ?? json, json };
  } catch (error) {
    const timeout = error instanceof Error && error.name === "TimeoutError";
    return {
      ok: false,
      status: 504,
      error: timeout ? `Supplier ${SUPPLIER_NAME} tidak merespons (timeout).` : `Gagal menghubungi supplier ${SUPPLIER_NAME}.`,
    };
  }
}

function pickList(data: unknown): unknown[] {
  if (Array.isArray(data)) return data;
  const rec = asRecord(data);
  for (const key of ["products", "items", "data", "results", "list"]) {
    if (Array.isArray(rec[key])) return rec[key] as unknown[];
  }
  return [];
}

function normalizeSupplierProduct(raw: Record<string, unknown>): SupplierProduct | null {
  const id = String(raw.id ?? raw.product_id ?? raw.code ?? raw.sku ?? raw.slug ?? "").trim();
  const name = String(raw.name ?? raw.title ?? raw.product_name ?? "").trim();
  if (!id || !name) return null;

  // aisubs sends `price: { IDR, USD }` (base tier); other shapes are kept as fallbacks.
  const prices = asRecord(
    raw.price && typeof raw.price === "object" ? raw.price : (raw.prices ?? raw.price_list),
  );
  const scalarPrice = typeof raw.price === "number" || typeof raw.price === "string" ? raw.price : undefined;
  const priceIdr = Math.max(
    0,
    Math.round(
      toNumber(
        raw.price_idr ?? prices.IDR ?? prices.idr ?? raw.idr_price ?? scalarPrice ?? raw.unit_price ?? 0,
      ),
    ),
  );

  const stockRaw = raw.stock ?? raw.available ?? raw.quantity ?? raw.available_stock;
  const stock = stockRaw == null ? null : Math.max(0, Math.floor(toNumber(stockRaw)));
  const availabilityRaw = String(raw.availability ?? raw.status ?? "").toLowerCase();
  const inStock =
    raw.in_stock === true ||
    availabilityRaw === "in_stock" ||
    availabilityRaw === "available" ||
    (availabilityRaw === "" && (stock == null || stock > 0));

  return {
    id,
    name,
    description: describeProduct(raw),
    category: String(raw.category ?? raw.category_name ?? raw.group ?? "Produk Digital").trim(),
    price_idr: priceIdr,
    stock: stock ?? (inStock ? 10 : 0),
    availability: inStock && stock !== 0 ? "in_stock" : "out_of_stock",
    requires_email: Boolean(raw.requires_email ?? raw.need_email ?? raw.email_required),
    image_url: raw.image_url ? String(raw.image_url) : raw.image ? String(raw.image) : null,
  };
}

const DELIVERY_LABEL: Record<string, string> = {
  credentials: "Akun (email & password)",
  link: "Link aktivasi",
  key: "Kode / key",
  code: "Kode / key",
};

function describeProduct(raw: Record<string, unknown>): string {
  const explicit = raw.description ?? raw.desc;
  if (explicit) return String(explicit).trim();
  const warranty = String(raw.warranty ?? "").trim();
  const delivery = String(raw.delivery ?? "").trim().toLowerCase();
  const parts = [
    warranty ? (/^no\b/i.test(warranty) ? "Tanpa garansi" : `Garansi: ${warranty}`) : "",
    delivery ? `Pengiriman: ${DELIVERY_LABEL[delivery] ?? delivery}` : "",
  ].filter(Boolean);
  return parts.length ? parts.join(" · ") : "Produk digital resmi dari supplier.";
}

export async function fetchSupplierProducts(options?: {
  search?: string;
}): Promise<{ ok: true; products: SupplierProduct[] } | { ok: false; error: string }> {
  const res = await supplierFetch("/products");
  if (!res.ok) return { ok: false, error: `Gagal mengambil katalog supplier: ${res.error}` };

  const q = options?.search?.trim().toLowerCase();
  const products = pickList(res.data)
    .map((item) => normalizeSupplierProduct(asRecord(item)))
    .filter((item): item is SupplierProduct => item !== null)
    .filter((item) => !q || item.name.toLowerCase().includes(q) || item.category.toLowerCase().includes(q));

  return { ok: true, products };
}

export async function fetchSupplierBalance(): Promise<
  { ok: true; balance: SupplierBalance } | { ok: false; error: string }
> {
  const res = await supplierFetch("/balance");
  if (!res.ok) return { ok: false, error: res.error };

  const inner = asRecord(res.data);
  const balances = asRecord(inner.balances ?? inner.balance);
  const idr = toNumber(inner.IDR ?? inner.idr ?? inner.balance_idr ?? balances.IDR ?? balances.idr ?? inner.balance ?? 0);
  const usdRaw = inner.USD ?? inner.usd ?? inner.balance_usd ?? balances.USD ?? balances.usd;
  return {
    ok: true,
    balance: { balance_idr: idr, balance_usd: usdRaw != null ? toNumber(usdRaw) : null, raw: inner },
  };
}

/** Pulls whatever the supplier delivered (accounts, keys, links) into one text block. */
function extractDelivered(inner: Record<string, unknown>): string {
  const candidate =
    inner.delivered ??
    inner.delivery ??
    inner.deliveries ??
    inner.accounts ??
    inner.account ??
    inner.credentials ??
    inner.items ??
    inner.keys ??
    inner.key ??
    inner.codes ??
    inner.result ??
    inner.content ??
    "";
  if (Array.isArray(candidate)) {
    return candidate
      .map((entry) => (entry && typeof entry === "object" ? formatEntry(entry as Record<string, unknown>) : String(entry)))
      .join("\n")
      .trim();
  }
  if (candidate && typeof candidate === "object") return formatEntry(candidate as Record<string, unknown>);
  return String(candidate).trim();
}

/** email|password|2fa style lines parse into account deliveries; anything else stays readable text. */
function formatEntry(entry: Record<string, unknown>): string {
  const email = entry.email ?? entry.username ?? entry.login ?? entry.account;
  const password = entry.password ?? entry.pass;
  if (email && password) {
    const twofa = entry.two_factor_secret ?? entry["2fa"] ?? entry.otp_secret ?? entry.totp;
    return [email, password, twofa].filter(Boolean).map(String).join("|");
  }
  return JSON.stringify(entry);
}

function toOrderResult(data: unknown): SupplierOrderResult {
  const inner = asRecord(asRecord(data).order ?? data);
  return {
    supplierOrderId: inner.id != null ? String(inner.id) : inner.order_id != null ? String(inner.order_id) : null,
    status: String(inner.status ?? inner.state ?? "").toLowerCase(),
    deliveredKey: extractDelivered(inner),
    raw: inner,
  };
}

const PENDING_STATUSES = new Set(["pending", "processing", "queued", "created", "in_progress"]);

/**
 * Buys from the supplier. `clientOrderId` makes the call idempotent: retrying with the same id never
 * buys twice. If the order is still processing, polls GET /orders/{id} for up to ~20 seconds.
 */
export async function createSupplierOrder(input: {
  productId: string;
  quantity: number;
  clientOrderId: string;
  currency?: "IDR" | "USD";
}): Promise<({ ok: true } & SupplierOrderResult) | { ok: false; error: string }> {
  const res = await supplierFetch("/orders", {
    method: "POST",
    body: {
      product: input.productId,
      quantity: Math.max(1, Math.min(100, Math.floor(input.quantity))),
      currency: input.currency ?? "IDR",
      client_order_id: input.clientOrderId,
    },
  });
  if (!res.ok) return { ok: false, error: `Order ke supplier gagal: ${res.error}` };

  let result = toOrderResult(res.data);
  for (let attempt = 0; attempt < 5 && !result.deliveredKey && PENDING_STATUSES.has(result.status); attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 4000));
    const check = await supplierFetch(`/orders/${encodeURIComponent(input.clientOrderId)}`);
    if (check.ok) result = toOrderResult(check.data);
  }

  if (["failed", "cancelled", "canceled", "refunded", "error"].includes(result.status)) {
    return { ok: false, error: `Order supplier berstatus ${result.status}.` };
  }
  return { ok: true, ...result };
}

export function calculateSuggestedPricing(input: {
  costPrice: number;
  strategy: PricingStrategy;
  markupPercent: number;
  fixedProfit: number;
  rounding: RoundingMode;
  addCompareAtPrice: boolean;
}) {
  const cost = Math.max(0, Math.round(input.costPrice));
  let rawSelling = cost;

  if (input.strategy === "smart_tier") {
    if (cost < 15000) {
      rawSelling = Math.max(cost + 6000, Math.round(cost * 1.5));
    } else if (cost < 50000) {
      rawSelling = Math.round(cost * 1.35);
    } else if (cost < 150000) {
      rawSelling = Math.round(cost * 1.25);
    } else {
      rawSelling = Math.round(cost * 1.2);
    }
  } else if (input.strategy === "percent") {
    rawSelling = Math.round(cost * (1 + Math.max(0, input.markupPercent) / 100));
  } else {
    rawSelling = cost + Math.max(0, Math.round(input.fixedProfit));
  }

  let sellingPrice = rawSelling;
  if (input.rounding === "round_1000") {
    sellingPrice = Math.ceil(rawSelling / 1000) * 1000;
  } else if (input.rounding === "nice_900") {
    if (rawSelling >= 10000) {
      const thousands = Math.ceil(rawSelling / 1000);
      const endsWith = thousands % 10;
      const adjustedThousands =
        endsWith <= 5 && thousands >= 15 ? thousands - endsWith + 5 : thousands - endsWith + 9;
      sellingPrice = Math.max(Math.ceil(rawSelling / 1000) * 1000, adjustedThousands * 1000);
      // Keep psychological pricing close (max +4000 above rawSelling)
      if (sellingPrice - rawSelling > 4000) {
        sellingPrice = Math.ceil(rawSelling / 1000) * 1000;
      }
    } else {
      sellingPrice = Math.ceil(rawSelling / 500) * 500;
    }
  }

  // Ensure selling price always stays profitable above cost + payment fee buffer
  if (sellingPrice <= cost) {
    sellingPrice = cost + 5000;
  }

  const estimatedPaymentFee = Math.round(sellingPrice * 0.007); // ~0.7% QRIS MDR estimate
  const netProfit = sellingPrice - cost - estimatedPaymentFee;
  const marginPercent = sellingPrice > 0 ? Math.round((netProfit / sellingPrice) * 100) : 0;
  const compareAtPrice = input.addCompareAtPrice
    ? Math.ceil((sellingPrice * 1.28) / 1000) * 1000
    : null;

  return {
    costPrice: cost,
    sellingPrice,
    compareAtPrice,
    estimatedPaymentFee,
    netProfit,
    marginPercent,
  };
}
