import { after } from "next/server";
import { query, queryOne } from "@/lib/db";
import { formatRupiah, paymentMethodLabel } from "@/lib/format";
import { escapeTelegramHtml as esc, notifyAdminTelegram } from "@/lib/telegram";

type NotifyKind = "created" | "paid";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/+$/, "");

async function buildMessage(orderId: string, kind: NotifyKind, via?: string): Promise<string | null> {
  const order = await queryOne<{
    id: string;
    order_number: string;
    customer_name: string;
    customer_email: string | null;
    customer_phone: string | null;
    total: number;
    payment_method: string;
  }>(
    `select id, order_number, customer_name, customer_email, customer_phone, total, payment_method
     from orders where id = $1 limit 1`,
    [orderId],
  );
  if (!order) return null;
  const items = await query<{ product_name: string; quantity: number }>(
    `select product_name, quantity from order_items where order_id = $1 order by created_at`,
    [orderId],
  );

  const title = kind === "created" ? "🛒 <b>Pesanan baru</b>" : "✅ <b>Pembayaran diterima</b>";
  const lines = [
    `${title} · <code>${esc(order.order_number)}</code>`,
    "",
    ...items.map((i) => `• ${esc(i.product_name)} × ${Number(i.quantity)}`),
    "",
    `Total: <b>${esc(formatRupiah(Number(order.total)))}</b>`,
    `Bayar: ${esc(paymentMethodLabel[order.payment_method] ?? order.payment_method)}${via ? ` · ${esc(via)}` : ""}`,
    `Pembeli: ${esc(order.customer_name)}`,
  ];
  if (order.customer_email) lines.push(`Email: ${esc(order.customer_email)}`);
  if (order.customer_phone) lines.push(`HP: <code>${esc(order.customer_phone)}</code>`);
  lines.push(
    "",
    kind === "created"
      ? "Menunggu pembayaran QRIS."
      : "Kirim produknya di Admin → Orders.",
  );
  if (SITE_URL) {
    lines.push(`<a href="${esc(`${SITE_URL}/admin/orders?selected=${order.id}`)}">Buka di Admin</a>`);
  }
  return lines.join("\n");
}

async function send(orderId: string, kind: NotifyKind, via?: string) {
  try {
    const text = await buildMessage(orderId, kind, via);
    if (text) {
      await notifyAdminTelegram(text, [
        kind === "paid"
          ? [{ text: "📤 Kirim produk", callback_data: `o:dl:${orderId}` }, { text: "📦 Detail", callback_data: `o:v:${orderId}` }]
          : [{ text: "📦 Detail pesanan", callback_data: `o:v:${orderId}` }],
      ]);
    }
  } catch (error) {
    console.error("[telegram] order notification failed:", error);
  }
}

/**
 * Notifies the admin on Telegram without delaying the response. Falls back to sending inline
 * when called outside a request (scripts).
 */
export function notifyOrderTelegram(orderId: string, kind: NotifyKind, via?: string) {
  try {
    after(() => send(orderId, kind, via));
  } catch {
    void send(orderId, kind, via);
  }
}
