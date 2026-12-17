import { queryOne } from "@/lib/db";

// Admin notifications through a Telegram bot. The bot token and chat id come from env
// (TELEGRAM_BOT_TOKEN, TELEGRAM_ADMIN_CHAT_ID) or from Admin → Pengaturan (site_settings).

const API_BASE = "https://api.telegram.org";
const TIMEOUT_MS = 8000;

export const TELEGRAM_TOKEN_PATTERN = /^\d{5,15}:[A-Za-z0-9_-]{30,64}$/;
export const TELEGRAM_CHAT_ID_PATTERN = /^-?\d{3,20}$/;

function clean(value: string | null | undefined): string | null {
  const v = value?.trim();
  return v ? v : null;
}

export async function getTelegramConfig(): Promise<{
  token: string | null;
  chatId: string | null;
  /** Set when the admin bot webhook is active (Admin → Pengaturan → Aktifkan perintah bot). */
  webhookSecret: string | null;
}> {
  const [tokenRow, chatRow, secretRow] = await Promise.all([
    queryOne<{ value: string | null }>(`select value from site_settings where key = 'telegram_bot_token' limit 1`),
    queryOne<{ value: string | null }>(`select value from site_settings where key = 'telegram_admin_chat_id' limit 1`),
    queryOne<{ value: string | null }>(`select value from site_settings where key = 'telegram_webhook_secret' limit 1`),
  ]);
  return {
    token: clean(process.env.TELEGRAM_BOT_TOKEN) ?? clean(tokenRow?.value),
    chatId: clean(process.env.TELEGRAM_ADMIN_CHAT_ID) ?? clean(chatRow?.value),
    webhookSecret: clean(secretRow?.value),
  };
}

export type InlineKeyboard = { text: string; callback_data?: string; url?: string }[][];

export function escapeTelegramHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

type TelegramResult<T> = { ok: true; result: T } | { ok: false; error: string };

export async function telegramApi<T>(
  token: string,
  method: string,
  body?: Record<string, unknown>,
): Promise<TelegramResult<T>> {
  try {
    const res = await fetch(`${API_BASE}/bot${token}/${method}`, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const json = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: T; description?: string };
    if (!res.ok || !json.ok) return { ok: false, error: json.description || `HTTP ${res.status}` };
    return { ok: true, result: json.result as T };
  } catch (error) {
    const timeout = error instanceof Error && error.name === "TimeoutError";
    return { ok: false, error: timeout ? "Telegram tidak merespons (timeout)." : "Gagal menghubungi Telegram." };
  }
}

/** Sends an HTML message to the admin chat. Never throws: a failed notification must not break an order. */
export async function notifyAdminTelegram(
  html: string,
  keyboard?: InlineKeyboard,
): Promise<{ ok: boolean; error?: string }> {
  const cfg = await getTelegramConfig().catch(() => null);
  if (!cfg?.token || !cfg.chatId) return { ok: false, error: "Bot Telegram belum diatur." };
  const res = await telegramApi(cfg.token, "sendMessage", {
    chat_id: cfg.chatId,
    text: html,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    // Buttons only work while the admin bot webhook is active.
    ...(keyboard && cfg.webhookSecret ? { reply_markup: { inline_keyboard: keyboard } } : {}),
  });
  if (!res.ok) console.error("[telegram] notify failed:", res.error);
  return res.ok ? { ok: true } : { ok: false, error: res.error };
}

export type TelegramStatus = {
  tokenSet: boolean;
  chatIdSet: boolean;
  commandsActive: boolean;
  fromEnv: boolean;
  botUsername: string | null;
  error: string | null;
};

/** Admin-only status: never returns the token or chat id themselves. */
export async function getTelegramStatus(): Promise<TelegramStatus> {
  const { token, chatId, webhookSecret } = await getTelegramConfig();
  const fromEnv = Boolean(clean(process.env.TELEGRAM_BOT_TOKEN));
  if (!token) {
    return { tokenSet: false, chatIdSet: Boolean(chatId), commandsActive: false, fromEnv, botUsername: null, error: null };
  }
  const [me, hook] = await Promise.all([
    telegramApi<{ username?: string }>(token, "getMe"),
    telegramApi<{ url?: string }>(token, "getWebhookInfo"),
  ]);
  return {
    tokenSet: true,
    chatIdSet: Boolean(chatId),
    commandsActive: Boolean(webhookSecret && hook.ok && hook.result.url),
    fromEnv,
    botUsername: me.ok ? (me.result.username ?? null) : null,
    error: me.ok ? null : me.error,
  };
}
