import { getProducts } from "@/lib/store-queries";
import { query, queryOne } from "@/lib/db";
import { formatRupiah, orderStatusLabel, paymentStatusLabel } from "@/lib/format";
import { getSiteSettings } from "@/lib/settings";
import type { ChatMessage } from "@/types/store";

const HUMAN_INTENT_REGEX =
  /\b(admin|live\s*chat|manusia|cs\s*asli|operator|staff|komplain|refund|bantu\s*langsung|bicara\s*dengan\s*admin|hubungi\s*admin)\b/i;

export function detectsAdminHandoffIntent(message: string) {
  return HUMAN_INTENT_REGEX.test(message);
}

async function getSecretSetting(key: string): Promise<string | null> {
  const row = await queryOne<{ value: string | null }>(
    `select value from site_settings where key = $1 limit 1`,
    [key],
  );
  const val = row?.value?.trim();
  return val ? val : null;
}

async function buildStoreContext(userMessage: string) {
  const [settings, products, promos] = await Promise.all([
    getSiteSettings(),
    getProducts({ activeOnly: true, limit: 25 }),
    query<{ code: string; discount_type: string; discount_value: number; description: string | null }>(
      `select code, discount_type, discount_value, description from promo_codes where is_active = true limit 10`,
    ),
  ]);

  const orderMatch = userMessage.toUpperCase().match(/\b(?:CRD|TDM)-[A-Z0-9-]{4,16}\b/);
  let orderContext = "";
  if (orderMatch) {
    const order = await queryOne<{
      order_number: string;
      payment_status: string;
      order_status: string;
      total: number;
      payment_method: string;
    }>(
      `select order_number, payment_status, order_status, total, payment_method
       from orders where order_number = $1 limit 1`,
      [orderMatch[0]],
    );
    if (order) {
      orderContext = `\nData Pesanan ${order.order_number}: total ${formatRupiah(Number(order.total))}, metode ${order.payment_method}, pembayaran=${paymentStatusLabel[order.payment_status] ?? order.payment_status}, status=${orderStatusLabel[order.order_status] ?? order.order_status}.`;
    } else {
      orderContext = `\nPesanan ${orderMatch[0]} tidak ditemukan di database.`;
    }
  }

  const productSummary = products.length
    ? products
        .map(
          (p) =>
            `- ${p.name} (${p.product_type === "digital" ? "Digital" : "Fisik"}): ${formatRupiah(p.price)}, stok ${p.stock}, garansi: ${p.has_warranty ? p.warranty_text || "Bergaransi" : "Non-Garansi (No Warranty)"}, url: /products/${p.slug}`,
        )
        .join("\n")
    : "Belum ada produk aktif di katalog saat ini.";

  const promoSummary = promos.length
    ? promos
        .map(
          (pr) =>
            `- ${pr.code}: ${pr.discount_type === "percent" ? `${pr.discount_value}%` : formatRupiah(Number(pr.discount_value))} (${pr.description || "Promo aktif"})`,
        )
        .join("\n")
    : "Belum ada kode promo aktif.";

  const paymentMethods = [
    settings.qrisImageUrl ? "QRIS (scan langsung di halaman pembayaran)" : "QRIS",
    settings.gopayNumber ? `GoPay (${settings.gopayNumber} a.n. ${settings.gopayName || settings.brandText})` : "GoPay",
    settings.shopeepayNumber
      ? `ShopeePay (${settings.shopeepayNumber} a.n. ${settings.shopeepayName || settings.brandText})`
      : "ShopeePay",
    settings.danaNumber ? `DANA (${settings.danaNumber} a.n. ${settings.danaName || settings.brandText})` : "DANA",
    settings.ovoNumber ? `OVO (${settings.ovoNumber} a.n. ${settings.ovoName || settings.brandText})` : "OVO",
    settings.accountNumber
      ? `Transfer Bank ${settings.bankName} (${settings.accountNumber} a.n. ${settings.accountName})`
      : "Transfer Bank",
  ].join(", ");

  return {
    settings,
    products,
    promos,
    orderContext,
    systemPrompt: `Kamu adalah Crestt CS AI, asisten customer service resmi untuk toko "${settings.brandText}".
Jawab dalam Bahasa Indonesia yang ramah, ringkas (maksimal 4-5 kalimat kecuali merinci daftar), jelas, dan akurat.
HANYA gunakan fakta di bawah ini. Jangan pernah mengarang harga, produk, atau nomor rekening.

Produk aktif di database:
${productSummary}

Promo aktif:
${promoSummary}

Metode pembayaran yang tersedia:
${paymentMethods}

Alur belanja & pengiriman produk digital:
1. Pembeli checkout dan memilih QRIS / GoPay / ShopeePay / DANA / OVO / Transfer Bank.
2. Di halaman Instruksi Pembayaran, pembeli dapat langsung mengunggah screenshot Bukti Sudah Transfer.
3. Setelah admin menyetujui pembayaran, pembeli menerima Token Redeem & data akun (Email, Password, 2FA, atau file .txt) langsung di halaman Status Pesanan dan /redeem.
4. Jika pembeli membutuhkan bantuan manual, verifikasi darurat, atau komplain, sarankan klik tombol "Hubungkan ke Admin".${orderContext}`,
  };
}

async function callGeminiApi(input: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  history: { role: "user" | "model"; text: string }[];
}): Promise<string | null> {
  const safeModel = input.model.replace(/^models\//, "").trim() || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(safeModel)}:generateContent?key=${encodeURIComponent(input.apiKey)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 16_000);

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: input.systemPrompt }],
        },
        contents: input.history.map((m) => ({
          role: m.role,
          parts: [{ text: m.text }],
        })),
        generationConfig: {
          temperature: 0.45,
          maxOutputTokens: 512,
        },
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const text = parts.map((p) => p.text ?? "").join("").trim();
    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function callOpenAiCompatible(input: {
  baseUrl: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  history: { role: "user" | "assistant"; content: string }[];
}): Promise<string | null> {
  const endpoint = `${input.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14_000);
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${input.apiKey}`,
      },
      body: JSON.stringify({
        model: input.model,
        temperature: 0.4,
        max_tokens: 450,
        messages: [{ role: "system", content: input.systemPrompt }, ...input.history],
      }),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateCsAiReply(input: {
  userMessage: string;
  history: ChatMessage[];
}): Promise<{ reply: string; escalateToAdmin: boolean; provider: string }> {
  if (detectsAdminHandoffIntent(input.userMessage)) {
    return {
      escalateToAdmin: true,
      provider: "handoff",
      reply:
        "Baik kak! Saya sudah meneruskan percakapan ini ke **Live Chat Admin**. Mohon tunggu sebentar, admin akan membalas langsung di ruang chat ini.",
    };
  }

  const ctx = await buildStoreContext(input.userMessage);
  const relevantHistory = input.history
    .filter((m) => m.sender_role === "customer" || m.sender_role === "ai" || m.sender_role === "admin")
    .slice(-10);

  // 1. Primary: Google Gemini API (env GEMINI_API_KEY / GOOGLE_API_KEY or Admin Settings gemini_api_key)
  const dbGeminiKey = await getSecretSetting("gemini_api_key");
  const dbGeminiModel = await getSecretSetting("gemini_model");
  const envGeminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  const geminiKey =
    (envGeminiKey && envGeminiKey !== "[SENSITIVE]" ? envGeminiKey : null) || dbGeminiKey;
  const geminiModel = process.env.GEMINI_MODEL || dbGeminiModel || "gemini-2.5-flash";

  if (geminiKey) {
    const geminiContents = relevantHistory.map((m) => ({
      role: (m.sender_role === "customer" ? "user" : "model") as "user" | "model",
      text: m.content,
    }));
    // Gemini requires conversation to start with a user turn
    const firstUserIdx = geminiContents.findIndex((m) => m.role === "user");
    const validGeminiContents =
      firstUserIdx >= 0
        ? geminiContents.slice(firstUserIdx)
        : [{ role: "user" as const, text: input.userMessage }];

    const geminiReply = await callGeminiApi({
      apiKey: geminiKey,
      model: geminiModel,
      systemPrompt: ctx.systemPrompt,
      history: validGeminiContents,
    });
    if (geminiReply) {
      return { reply: geminiReply, escalateToAdmin: false, provider: `gemini:${geminiModel}` };
    }
  }

  // 2. Secondary: OpenRouter / AI_API_KEY if configured
  const aiApiKey = process.env.AI_API_KEY;
  if (aiApiKey && aiApiKey !== "[SENSITIVE]") {
    const llmReply = await callOpenAiCompatible({
      baseUrl: process.env.AI_BASE_URL || "https://openrouter.ai/api/v1",
      apiKey: aiApiKey,
      model: process.env.AI_MODEL || "inclusionai/ling-3.2-flash:free",
      systemPrompt: ctx.systemPrompt,
      history: relevantHistory.map((m) => ({
        role: (m.sender_role === "customer" ? "user" : "assistant") as "user" | "assistant",
        content: m.content,
      })),
    });
    if (llmReply) return { reply: llmReply, escalateToAdmin: false, provider: "openrouter" };
  }

  // 3. Resilient live-DB grounded Indonesian CS responder
  const lower = input.userMessage.toLowerCase();

  if (ctx.orderContext) {
    return {
      escalateToAdmin: false,
      provider: "db-grounded",
      reply: `${ctx.orderContext.trim()}\n\nJika sudah melakukan pembayaran, kakak bisa langsung unggah screenshot **Bukti Transfer** di halaman Instruksi Pembayaran atau klik **Hubungkan ke Admin** untuk verifikasi cepat.`,
    };
  }

  if (/(bayar|qris|gopay|shopeepay|dana|ovo|transfer|rekening|bukti|tf)/i.test(lower)) {
    const lines: string[] = [
      `Kami menerima pembayaran via **QRIS**, **GoPay**, **ShopeePay**, **DANA**, **OVO**, dan **Transfer Bank**:`,
    ];
    if (ctx.settings.gopayNumber) {
      lines.push(`• GoPay: ${ctx.settings.gopayNumber} (${ctx.settings.gopayName || ctx.settings.brandText})`);
    }
    if (ctx.settings.shopeepayNumber) {
      lines.push(`• ShopeePay: ${ctx.settings.shopeepayNumber} (${ctx.settings.shopeepayName || ctx.settings.brandText})`);
    }
    if (ctx.settings.danaNumber) {
      lines.push(`• DANA: ${ctx.settings.danaNumber} (${ctx.settings.danaName || ctx.settings.brandText})`);
    }
    if (ctx.settings.ovoNumber) {
      lines.push(`• OVO: ${ctx.settings.ovoNumber} (${ctx.settings.ovoName || ctx.settings.brandText})`);
    }
    if (ctx.settings.accountNumber) {
      lines.push(`• ${ctx.settings.bankName || "Bank"}: ${ctx.settings.accountNumber} a.n. ${ctx.settings.accountName}`);
    }
    lines.push(
      `Setelah transfer, cukup upload screenshot **Bukti Sudah Transfer** di halaman Instruksi Pembayaran agar admin segera verifikasi.`,
    );
    return { escalateToAdmin: false, provider: "db-grounded", reply: lines.join("\n") };
  }

  if (/(redeem|akun|password|pw|2fa|txt|klaim|kirim|pengiriman)/i.test(lower)) {
    return {
      escalateToAdmin: false,
      provider: "db-grounded",
      reply:
        "Setelah pembayaran disetujui admin, kakak otomatis menerima **Token Redeem** dan detail akun (**Email, Password, 2FA**, atau file **.txt** yang bisa langsung diunduh) di halaman **Status Pesanan** maupun menu **/redeem**.",
    };
  }

  if (/(promo|diskon|kode|voucher|kupon)/i.test(lower)) {
    if (ctx.promos.length > 0) {
      const list = ctx.promos
        .map(
          (p) =>
            `• **${p.code}** (${p.discount_type === "percent" ? `${p.discount_value}%` : formatRupiah(Number(p.discount_value))})${p.description ? ` — ${p.description}` : ""}`,
        )
        .join("\n");
      return {
        escalateToAdmin: false,
        provider: "db-grounded",
        reply: `Promo aktif saat ini di ${ctx.settings.brandText}:\n${list}\n\nMasukkan kode promo di halaman checkout ya kak!`,
      };
    }
    return {
      escalateToAdmin: false,
      provider: "db-grounded",
      reply:
        "Saat ini belum ada kode promo aktif. Pantau terus katalog kami atau klik **Hubungkan ke Admin** untuk tanya promo bundle terbaru!",
    };
  }

  if (/(produk|harga|katalog|stok|beli|jual|ada apa)/i.test(lower)) {
    if (ctx.products.length > 0) {
      const top = ctx.products
        .slice(0, 5)
        .map((p) => `• **${p.name}** — ${formatRupiah(p.price)} (Stok: ${p.stock})`)
        .join("\n");
      return {
        escalateToAdmin: false,
        provider: "db-grounded",
        reply: `Berikut produk yang sedang tersedia di ${ctx.settings.brandText}:\n${top}\n\nKakak bisa lihat semua katalog di menu **/products** atau tanya detail produk tertentu di sini.`,
      };
    }
    return {
      escalateToAdmin: false,
      provider: "db-grounded",
      reply:
        "Katalog produk sedang diperbarui oleh admin. Klik **Hubungkan ke Admin** jika kakak ingin menanyakan ketersediaan produk tertentu secara langsung.",
    };
  }

  return {
    escalateToAdmin: false,
    provider: "db-grounded",
    reply: `Halo kak! Saya **Crestt CS AI** dari ${ctx.settings.brandText}. Kakak bisa tanya soal:\n• Daftar produk & harga terbaru\n• Metode bayar **QRIS / GoPay / ShopeePay / DANA / OVO / Bank** & upload bukti transfer\n• Cek status pesanan (kirim nomor order \`CRD-...\`) & cara klaim akun / 2FA / file \`.txt\`\n\nAtau klik tombol **Hubungkan ke Admin** untuk live chat langsung dengan admin kami!`,
  };
}
