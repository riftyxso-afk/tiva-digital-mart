import { queryOne } from "@/lib/db";
import { formatRupiah } from "@/lib/format";
import { telegramApi } from "@/lib/telegram";
import { clearState, esc, getState, show, type BotContext } from "@/lib/telegram-bot/core";
import * as crm from "@/lib/telegram-bot/crm";
import * as orders from "@/lib/telegram-bot/orders";
import * as products from "@/lib/telegram-bot/products";

export type TelegramUpdate = {
  update_id: number;
  message?: {
    message_id: number;
    chat: { id: number; type: string };
    text?: string;
    photo?: { file_id: string; file_size?: number }[];
  };
  callback_query?: {
    id: string;
    data?: string;
    message?: { message_id: number; chat: { id: number; type: string } };
  };
};

/** The chat an update belongs to, used to make sure only the admin chat is served. */
export function updateChatId(update: TelegramUpdate): string | null {
  const id = update.message?.chat.id ?? update.callback_query?.message?.chat.id;
  return id != null ? String(id) : null;
}

async function mainMenu(ctx: BotContext, note?: string) {
  const s = await queryOne<{
    need: number;
    unpaid: number;
    today_total: number;
    month_total: number;
    products: number;
    customers: number;
  }>(
    `select
       (select count(*)::int from orders o where o.payment_status = 'paid' and o.order_status not in ('completed','cancelled')
          and not exists (select 1 from order_deliveries d where d.order_id = o.id)) as need,
       (select count(*)::int from orders where payment_status = 'pending' and order_status not in ('cancelled','payment_rejected')) as unpaid,
       (select coalesce(sum(total),0)::int from orders where payment_status = 'paid'
          and (coalesce(paid_at, created_at) at time zone 'Asia/Jakarta')::date = (now() at time zone 'Asia/Jakarta')::date) as today_total,
       (select coalesce(sum(total),0)::int from orders where payment_status = 'paid'
          and date_trunc('month', coalesce(paid_at, created_at) at time zone 'Asia/Jakarta') = date_trunc('month', now() at time zone 'Asia/Jakarta')) as month_total,
       (select count(*)::int from products where is_active) as products,
       (select count(*)::int from crm_customers) as customers`,
  );
  const text = [
    note ? `${note}\n` : "",
    "🛠 <b>Panel Admin Crestt Digital</b>",
    "",
    `📤 Perlu dikirim: <b>${s?.need ?? 0}</b>`,
    `⏳ Belum bayar: ${s?.unpaid ?? 0}`,
    `💰 Omzet hari ini: <b>${esc(formatRupiah(s?.today_total ?? 0))}</b> · bulan ini ${esc(formatRupiah(s?.month_total ?? 0))}`,
    `🛍 Produk aktif: ${s?.products ?? 0} · 👥 Pelanggan: ${s?.customers ?? 0}`,
  ]
    .filter((l, i) => l !== "" || i > 1)
    .join("\n");
  await show(ctx, text, [
    [
      { text: `📤 Perlu dikirim (${s?.need ?? 0})`, callback_data: "o:l:need:0" },
      { text: "📦 Semua pesanan", callback_data: "o:l:all:0" },
    ],
    [
      { text: "🛍 Produk", callback_data: "p:l:0" },
      { text: "➕ Produk baru", callback_data: "p:new" },
    ],
    [
      { text: "👥 CRM", callback_data: "c:l:0" },
      { text: "🔎 Cari pelanggan", callback_data: "c:s" },
    ],
    [{ text: "🔄 Muat ulang", callback_data: "m" }],
  ]);
}

async function handleCommand(ctx: BotContext, command: string, arg: string) {
  await clearState(ctx.chatId);
  switch (command) {
    case "/start":
    case "/menu":
      return mainMenu(ctx);
    case "/batal":
      return mainMenu(ctx, "Dibatalkan.");
    case "/pesanan":
      return orders.listOrders(ctx, "need");
    case "/produk":
      return products.listProducts(ctx);
    case "/produkbaru":
      return products.startCreate(ctx);
    case "/crm":
      return crm.listCustomers(ctx);
    case "/cari":
      return arg ? crm.handleSearchText(ctx, arg) : crm.startSearch(ctx);
    default:
      return mainMenu(ctx, "Perintah tidak dikenal.");
  }
}

async function handleText(ctx: BotContext, text: string) {
  const trimmed = text.trim();
  const { state, data } = await getState(ctx.chatId);

  // /lewati is an answer inside the product wizard, not a command.
  if (trimmed.startsWith("/") && !(state === "product_new" && trimmed === "/lewati")) {
    const [command, ...rest] = trimmed.split(/\s+/);
    return handleCommand(ctx, command.split("@")[0].toLowerCase(), rest.join(" "));
  }

  switch (state) {
    case "order_deliver":
      return orders.handleDeliveryText(ctx, String(data.orderId ?? ""), text);
    case "product_edit":
      return products.handleProductEditText(ctx, data, text);
    case "product_new":
      return products.handleCreateText(ctx, data, trimmed);
    case "crm_search":
      return crm.handleSearchText(ctx, trimmed);
    case "crm_edit":
      return crm.handleEditText(ctx, data, text);
    case "crm_new":
      return crm.handleCreateText(ctx, data, trimmed);
    default:
      return mainMenu(ctx);
  }
}

async function handleCallback(ctx: BotContext, data: string) {
  const parts = data.split(":");
  switch (parts[0]) {
    case "m":
      await clearState(ctx.chatId);
      return mainMenu(ctx);
    case "o":
      return orders.handleOrderCallback(ctx, parts);
    case "p":
      if (parts[1] === "cat") {
        const { state, data: stateData } = await getState(ctx.chatId);
        if (state === "product_new") return products.handleCreateCategory(ctx, stateData, parts[2]);
        return;
      }
      return products.handleProductCallback(ctx, parts);
    case "c":
      return crm.handleCrmCallback(ctx, parts);
  }
}

/** Handles one update that already passed the secret and admin-chat checks. */
export async function handleAdminUpdate(token: string, chatId: string, update: TelegramUpdate) {
  if (update.callback_query) {
    const cq = update.callback_query;
    await telegramApi(token, "answerCallbackQuery", { callback_query_id: cq.id });
    return handleCallback({ token, chatId, messageId: cq.message?.message_id }, cq.data ?? "m");
  }

  const msg = update.message;
  if (!msg) return;
  const ctx: BotContext = { token, chatId };
  if (msg.photo?.length) {
    const { state, data } = await getState(chatId);
    if (state === "product_edit" && data.field === "img") {
      const largest = msg.photo[msg.photo.length - 1];
      return products.handleProductPhoto(ctx, data, largest.file_id);
    }
    return show(ctx, "Foto hanya dipakai saat mengubah gambar produk (🛍 Produk → pilih produk → ✏️ Gambar).");
  }
  if (msg.text) return handleText(ctx, msg.text);
}
