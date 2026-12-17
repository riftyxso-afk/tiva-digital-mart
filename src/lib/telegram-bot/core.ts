import { query, queryOne } from "@/lib/db";
import { escapeTelegramHtml, telegramApi, type InlineKeyboard } from "@/lib/telegram";

export const esc = escapeTelegramHtml;
export type { InlineKeyboard };

/** One incoming update from the admin chat. `messageId` is set for button presses so screens edit in place. */
export type BotContext = {
  token: string;
  chatId: string;
  messageId?: number;
};

export const PAGE_SIZE = 8;

export function actorId(ctx: BotContext) {
  return `telegram:${ctx.chatId}`;
}

/** Shows a screen: edits the pressed message when possible, otherwise sends a new one. */
export async function show(ctx: BotContext, html: string, keyboard: InlineKeyboard = []) {
  const markup = { inline_keyboard: keyboard };
  if (ctx.messageId) {
    const edited = await telegramApi(ctx.token, "editMessageText", {
      chat_id: ctx.chatId,
      message_id: ctx.messageId,
      text: html,
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
      reply_markup: markup,
    });
    if (edited.ok || /not modified/i.test(edited.error)) return;
  }
  await send(ctx, html, keyboard);
}

export async function send(ctx: BotContext, html: string, keyboard: InlineKeyboard = []) {
  await telegramApi(ctx.token, "sendMessage", {
    chat_id: ctx.chatId,
    text: html,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    reply_markup: { inline_keyboard: keyboard },
  });
}

// ---- Conversation state (what the bot is waiting for from the admin) ----

export type BotState = { state: string; data: Record<string, unknown> };

export async function getState(chatId: string): Promise<BotState> {
  const row = await queryOne<{ state: string; data: Record<string, unknown> }>(
    `select state, data from telegram_bot_state where chat_id = $1`,
    [chatId],
  );
  return row ?? { state: "idle", data: {} };
}

export async function setState(chatId: string, state: string, data: Record<string, unknown> = {}) {
  await query(
    `insert into telegram_bot_state (chat_id, state, data, updated_at)
     values ($1, $2, $3, now())
     on conflict (chat_id) do update set state = excluded.state, data = excluded.data, updated_at = now()`,
    [chatId, state, JSON.stringify(data)],
  );
}

export async function clearState(chatId: string) {
  await setState(chatId, "idle", {});
}

// ---- Small parsing helpers ----

/** "45.000", "Rp 45000", "45rb", "1,5jt" → integer rupiah. Returns null when not a number. */
export function parseRupiah(input: string): number | null {
  const raw = input.trim().toLowerCase().replace(/rp\.?/g, "").replace(/\s+/g, "");
  const m = raw.match(/^(\d+(?:[.,]\d+)?)(rb|k|ribu|jt|juta)?$/);
  if (m && m[2]) {
    const base = Number(m[1].replace(",", "."));
    const mult = m[2] === "jt" || m[2] === "juta" ? 1_000_000 : 1_000;
    return Number.isFinite(base) ? Math.round(base * mult) : null;
  }
  const digits = raw.replace(/[.,]/g, "");
  return /^\d{1,10}$/.test(digits) ? Number(digits) : null;
}

export function isClearValue(input: string) {
  return ["-", "kosong", "hapus", "none"].includes(input.trim().toLowerCase());
}

export function shortDate(value: string | Date | null | undefined) {
  if (!value) return "-";
  return new Date(value).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function truncate(text: string, max: number) {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export function pager(prefix: string, page: number, hasNext: boolean): InlineKeyboard[number] {
  const row: InlineKeyboard[number] = [];
  if (page > 0) row.push({ text: "◀️ Sebelumnya", callback_data: `${prefix}:${page - 1}` });
  if (hasNext) row.push({ text: "Berikutnya ▶️", callback_data: `${prefix}:${page + 1}` });
  return row;
}

export const BACK_TO_MENU = { text: "🏠 Menu", callback_data: "m" };
export const CANCEL_HINT = "Ketik /batal untuk membatalkan.";
