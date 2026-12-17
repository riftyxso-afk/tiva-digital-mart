import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getTelegramConfig, telegramApi } from "@/lib/telegram";
import { handleAdminUpdate, updateChatId, type TelegramUpdate } from "@/lib/telegram-bot";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

function secretMatches(expected: string, received: string | null) {
  if (!received) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Telegram admin bot webhook. Telegram signs every call with the secret set in setWebhook
 * (X-Telegram-Bot-Api-Secret-Token). Only the configured admin chat is served; every other
 * chat is ignored. Always answers 200 so Telegram does not retry a handled update.
 */
export async function POST(request: Request) {
  const cfg = await getTelegramConfig();
  if (!cfg.token || !cfg.chatId || !cfg.webhookSecret) {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
  if (!secretMatches(cfg.webhookSecret, request.headers.get("x-telegram-bot-api-secret-token"))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const update = (await request.json().catch(() => null)) as TelegramUpdate | null;
  if (!update || typeof update.update_id !== "number") return NextResponse.json({ ok: true });

  // Telegram retries until it gets a 2xx; each update is handled once.
  const fresh = await query(
    `insert into telegram_updates (update_id) values ($1) on conflict do nothing returning update_id`,
    [update.update_id],
  );
  if (!fresh.length) return NextResponse.json({ ok: true });
  if (update.update_id % 50 === 0) {
    await query(`delete from telegram_updates where received_at < now() - interval '3 days'`).catch(() => undefined);
  }

  const chatId = updateChatId(update);
  if (chatId !== cfg.chatId) {
    if (update.callback_query) {
      await telegramApi(cfg.token, "answerCallbackQuery", { callback_query_id: update.callback_query.id });
    }
    return NextResponse.json({ ok: true });
  }

  try {
    await handleAdminUpdate(cfg.token, chatId, update);
  } catch (error) {
    console.error("[telegram-bot] update failed:", error);
    await telegramApi(cfg.token, "sendMessage", {
      chat_id: chatId,
      text: "⚠️ Terjadi kesalahan saat memproses perintah. Coba lagi atau ketik /menu.",
    });
  }
  return NextResponse.json({ ok: true });
}

export function GET() {
  return NextResponse.json({ ok: false }, { status: 405 });
}
