import { queryOne } from "@/lib/db";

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
  balance_usdt: number | null;
  raw?: Record<string, unknown>;
};

export type PricingStrategy = "smart_tier" | "percent" | "fixed";
export type RoundingMode = "nice_900" | "round_1000" | "exact";

export async function getSupplierConfig(): Promise<{
  baseUrl: string;
  apiKey: string | null;
  source: "env" | "database" | "none";
}> {
  const [dbKeyRow, dbUrlRow] = await Promise.all([
    queryOne<{ value: string | null }>(`select value from site_settings where key = 'supplier_api_key' limit 1`),
    queryOne<{ value: string | null }>(`select value from site_settings where key = 'supplier_base_url' limit 1`),
  ]);

  const envKey = process.env.REZEKI_API_KEY?.trim();
  const validEnvKey = envKey && envKey !== "[SENSITIVE]" ? envKey : null;
  const dbKey = dbKeyRow?.value?.trim() || null;

  const baseUrl = (
    dbUrlRow?.value?.trim() ||
    process.env.REZEKI_API_BASE_URL?.trim() ||
    "https://api.prastyaaneki.biz.id"
  ).replace(/\/+$/, "");

  if (validEnvKey) return { baseUrl, apiKey: validEnvKey, source: "env" };
  if (dbKey) return { baseUrl, apiKey: dbKey, source: "database" };
  return { baseUrl, apiKey: null, source: "none" };
}

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function normalizeSupplierProduct(raw: Record<string, unknown>): SupplierProduct | null {
  const id = String(raw.product_id ?? raw.id ?? raw._id ?? "").trim();
  const name = String(raw.name ?? raw.title ?? raw.product_name ?? "").trim();
  if (!id || !name) return null;

  const priceIdr = Math.max(
    0,
    Math.round(toNumber(raw.price_idr ?? raw.api_price ?? raw.price ?? raw.unit_price ?? 0)),
  );
  const stock = Math.max(0, Math.floor(toNumber(raw.stock ?? raw.quantity ?? raw.available_stock ?? 0)));
  const availabilityRaw = String(raw.availability ?? "").toLowerCase();
  const availability: "in_stock" | "out_of_stock" =
    availabilityRaw === "out_of_stock" || (availabilityRaw !== "in_stock" && stock <= 0)
      ? "out_of_stock"
      : "in_stock";

  return {
    id,
    name,
    description: String(raw.description ?? raw.warranty ?? "Produk digital resmi dari supplier.").trim(),
    category: String(raw.category ?? raw.category_name ?? "Produk Digital").trim(),
    price_idr: priceIdr,
    stock: stock || (availability === "in_stock" ? 10 : 0),
    availability,
    requires_email: Boolean(raw.requires_email),
    image_url: raw.image_url ? String(raw.image_url) : null,
  };
}

export async function fetchSupplierProducts(options?: {
  search?: string;
  lang?: "id" | "en";
}): Promise<{ ok: true; products: SupplierProduct[] } | { ok: false; error: string }> {
  const cfg = await getSupplierConfig();
  if (!cfg.apiKey) {
    return {
      ok: false,
      error: "API Key supplier PRS Digital belum diatur. Masukkan X-API-Key di atas atau di env REZEKI_API_KEY.",
    };
  }

  const qs = new URLSearchParams({ lang: options?.lang ?? "id" });
  if (options?.search?.trim()) qs.set("search", options.search.trim());

  try {
    const res = await fetch(`${cfg.baseUrl}/v1/products?${qs.toString()}`, {
      headers: { "X-API-Key": cfg.apiKey, Accept: "application/json" },
      cache: "no-store",
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const detail = String(data.detail ?? data.message ?? data.error ?? `HTTP ${res.status}`);
      return { ok: false, error: `Gagal mengambil katalog supplier: ${detail}` };
    }

    const rawList = Array.isArray(data)
      ? data
      : Array.isArray(data.products)
        ? data.products
        : Array.isArray(data.data)
          ? data.data
          : Array.isArray(data.items)
            ? data.items
            : [];

    const products = rawList
      .map((item) => normalizeSupplierProduct((item ?? {}) as Record<string, unknown>))
      .filter((item): item is SupplierProduct => item !== null);

    return { ok: true, products };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Gagal menghubungi server supplier.",
    };
  }
}

export async function fetchSupplierBalance(): Promise<
  { ok: true; balance: SupplierBalance } | { ok: false; error: string }
> {
  const cfg = await getSupplierConfig();
  if (!cfg.apiKey) {
    return { ok: false, error: "API Key supplier belum diatur." };
  }

  try {
    const res = await fetch(`${cfg.baseUrl}/v1/balance`, {
      headers: { "X-API-Key": cfg.apiKey, Accept: "application/json" },
      cache: "no-store",
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return { ok: false, error: String(data.detail ?? data.message ?? `HTTP ${res.status}`) };
    }
    const inner = (data.data && typeof data.data === "object" ? data.data : data) as Record<string, unknown>;
    const balanceIdr = toNumber(inner.balance_idr ?? inner.balance ?? inner.saldo ?? 0);
    const balanceUsdt = inner.balance_usdt != null ? toNumber(inner.balance_usdt) : null;
    return { ok: true, balance: { balance_idr: balanceIdr, balance_usdt: balanceUsdt, raw: inner } };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Gagal mengecek saldo supplier." };
  }
}

export async function createSupplierOrder(input: {
  productId: string;
  quantity: number;
  email?: string | null;
  emails?: string[];
  currency?: "IDR" | "USDT";
}): Promise<
  | {
      ok: true;
      supplierOrderId: string | null;
      deliveredKey: string;
      balanceAfter: number | null;
      raw: Record<string, unknown>;
    }
  | { ok: false; error: string }
> {
  const cfg = await getSupplierConfig();
  if (!cfg.apiKey) {
    return { ok: false, error: "API Key supplier belum diatur." };
  }

  const body: Record<string, unknown> = {
    product_id: input.productId,
    quantity: Math.max(1, Math.min(100, Math.floor(input.quantity))),
    currency: input.currency ?? "IDR",
  };
  if (input.quantity > 1 && input.emails?.length) {
    body.emails = input.emails;
  } else if (input.email) {
    body.email = input.email;
  }

  try {
    const res = await fetch(`${cfg.baseUrl}/v1/order`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key": cfg.apiKey,
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || data.success === false) {
      const msg = String(data.detail ?? data.message ?? data.error ?? `HTTP ${res.status}`);
      return { ok: false, error: `Order ke supplier gagal: ${msg}` };
    }

    const inner = (data.data && typeof data.data === "object" ? data.data : data) as Record<string, unknown>;
    const rawDelivered =
      inner.delivered_key ??
      inner.delivered_keys ??
      inner.key ??
      inner.keys ??
      inner.account ??
      inner.result ??
      "";
    const deliveredKey = Array.isArray(rawDelivered)
      ? rawDelivered.map(String).join("\n")
      : typeof rawDelivered === "object" && rawDelivered !== null
        ? JSON.stringify(rawDelivered, null, 2)
        : String(rawDelivered);

    const balanceObj = (inner.balance ?? data.balance) as Record<string, unknown> | undefined;
    const balanceAfter =
      balanceObj && balanceObj.balance_after != null ? toNumber(balanceObj.balance_after) : null;

    return {
      ok: true,
      supplierOrderId: inner.order_id != null ? String(inner.order_id) : null,
      deliveredKey: deliveredKey.trim(),
      balanceAfter,
      raw: inner,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Gagal menghubungi endpoint order supplier.",
    };
  }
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
