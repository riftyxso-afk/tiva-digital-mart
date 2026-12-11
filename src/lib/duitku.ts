import { createHash, timingSafeEqual } from "crypto";

type DuitkuItem = {
  name: string;
  price: number;
  quantity: number;
};

type CreateDuitkuTransactionInput = {
  orderNumber: string;
  amount: number;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  paymentMethod: string;
  items: DuitkuItem[];
};

export type DuitkuTransactionResponse = {
  merchantCode?: string;
  reference?: string;
  paymentUrl?: string;
  vaNumber?: string;
  amount?: string | number;
  statusCode?: string;
  statusMessage?: string;
  [key: string]: unknown;
};

export type DuitkuCallbackPayload = {
  merchantCode?: string;
  amount?: string;
  merchantOrderId?: string;
  productDetail?: string;
  additionalParam?: string;
  paymentCode?: string;
  resultCode?: string;
  merchantUserId?: string;
  reference?: string;
  signature?: string;
  [key: string]: unknown;
};

const duitkuPaymentCodes: Record<string, string> = {
  qris: "SP",
  transfer_bank: "VC",
  dana: "DA",
  ovo: "OV",
  gopay: "NQ",
  shopeepay: "SA",
};

function md5(value: string) {
  return createHash("md5").update(value).digest("hex");
}

export function getDuitkuConfig() {
  const merchantCode = process.env.DUITKU_MERCHANT_CODE;
  const apiKey = process.env.DUITKU_API_KEY;
  const baseUrl = process.env.DUITKU_BASE_URL || "https://sandbox.duitku.com/webapi/api/merchant/v2";
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (!merchantCode || !apiKey) {
    throw new Error("Credential Duitku belum diisi. Set DUITKU_MERCHANT_CODE dan DUITKU_API_KEY di .env.local.");
  }

  return { merchantCode, apiKey, baseUrl, appUrl };
}

export function verifyDuitkuCallback(payload: DuitkuCallbackPayload) {
  let merchantCode: string;
  let apiKey: string;
  try {
    ({ merchantCode, apiKey } = getDuitkuConfig());
  } catch {
    return false;
  }
  if (!payload.amount || !payload.merchantOrderId || !payload.signature) return false;
  if (payload.merchantCode && payload.merchantCode !== merchantCode) return false;
  const expected = md5(`${merchantCode}${payload.amount}${payload.merchantOrderId}${apiKey}`);
  const a = Buffer.from(expected.toLowerCase());
  const b = Buffer.from(String(payload.signature).toLowerCase());
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function mapDuitkuPaymentStatus(resultCode?: string) {
  if (resultCode === "00") return "paid";
  if (resultCode === "01") return "pending";
  return "failed";
}

export async function createDuitkuTransaction(input: CreateDuitkuTransactionInput) {
  const { merchantCode, apiKey, baseUrl, appUrl } = getDuitkuConfig();
  const paymentAmount = Math.round(input.amount);
  const signature = md5(`${merchantCode}${input.orderNumber}${paymentAmount}${apiKey}`);
  const email = input.customerEmail || `customer-${input.orderNumber.toLowerCase()}@cresttdigital.local`;

  const payload = {
    merchantCode,
    paymentAmount,
    paymentMethod: duitkuPaymentCodes[input.paymentMethod] ?? "SP",
    merchantOrderId: input.orderNumber,
    productDetails: "Pesanan Crestt Digital",
    customerVaName: input.customerName,
    email,
    phoneNumber: input.customerPhone,
    itemDetails: input.items.map((item) => ({
      name: item.name,
      price: item.price,
      quantity: item.quantity,
    })),
    callbackUrl: `${appUrl}/api/duitku/callback`,
    returnUrl: `${appUrl}/order/${input.orderNumber}`,
    expiryPeriod: 1440,
    signature,
  };

  const response = await fetch(`${baseUrl}/createInvoice`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });

  const data = await response.json() as DuitkuTransactionResponse;
  if (!response.ok || data.statusCode && data.statusCode !== "00") {
    throw new Error(data.statusMessage || "Gagal membuat invoice Duitku.");
  }

  return data;
}
