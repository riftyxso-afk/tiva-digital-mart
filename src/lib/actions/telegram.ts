"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import {
  TELEGRAM_CHAT_ID_PATTERN,
  TELEGRAM_TOKEN_PATTERN,
  getTelegramConfig,
  getTelegramStatus,
  notifyAdminTelegram,
  telegramApi,
  type TelegramStatus,
} from "@/lib/telegram";

async function saveSetting(key: string, value: string) {
  await query(
    `insert into site_settings (key, value, updated_at)
     values ($1, $2, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [key, value],
  );
}

type ActionResult = { ok: true; message: string; status: TelegramStatus } | { ok: false; error: string };

export async function saveTelegramSettingsAction(formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  const token = String(formData.get("telegram_bot_token") ?? "").trim();
  const chatId = String(formData.get("telegram_admin_chat_id") ?? "").trim();
  if (!token && !chatId) return { ok: false, error: "Isi token bot atau Chat ID dulu." };

  if (token) {
    if (!TELEGRAM_TOKEN_PATTERN.test(token)) {
      return { ok: false, error: "Format token tidak valid. Salin token lengkap dari @BotFather." };
    }
    const me = await telegramApi<{ username?: string }>(token, "getMe");
    if (!me.ok) return { ok: false, error: `Token ditolak Telegram: ${me.error}` };
    await saveSetting("telegram_bot_token", token);
  }
  if (chatId) {
    if (!TELEGRAM_CHAT_ID_PATTERN.test(chatId)) return { ok: false, error: "Chat ID harus berupa angka." };
    await saveSetting("telegram_admin_chat_id", chatId);
  }

  revalidatePath("/admin/settings");
  return { ok: true, message: "Pengaturan bot Telegram tersimpan.", status: await getTelegramStatus() };
}

/** Reads the newest private message sent to the bot and stores that chat as the admin chat. */
export async function detectTelegramChatIdAction(): Promise<ActionResult> {
  await requireAdmin();
  const { token } = await getTelegramConfig();
  if (!token) return { ok: false, error: "Simpan token bot dulu." };

  const updates = await telegramApi<
    { message?: { chat?: { id: number; type: string; first_name?: string; username?: string } } }[]
  >(token, "getUpdates", { limit: 50, allowed_updates: ["message"] });
  if (!updates.ok) {
    const conflict = /conflict|webhook/i.test(updates.error);
    return {
      ok: false,
      error: conflict
        ? "Perintah bot sedang aktif, jadi Chat ID tidak bisa dideteksi otomatis. Matikan perintah bot dulu, deteksi Chat ID, lalu aktifkan lagi."
        : `Gagal membaca pesan bot: ${updates.error}`,
    };
  }

  const chat = updates.result
    .map((u) => u.message?.chat)
    .filter((c): c is NonNullable<typeof c> => Boolean(c && c.type === "private"))
    .at(-1);
  if (!chat) {
    return { ok: false, error: "Belum ada pesan ke bot. Buka bot di Telegram, kirim /start, lalu coba lagi." };
  }

  await saveSetting("telegram_admin_chat_id", String(chat.id));
  revalidatePath("/admin/settings");
  const who = chat.first_name || (chat.username ? `@${chat.username}` : "akun Anda");
  return {
    ok: true,
    message: `Chat ID tersimpan untuk ${who}. Notifikasi akan dikirim ke chat ini.`,
    status: await getTelegramStatus(),
  };
}

export async function sendTelegramTestAction(): Promise<ActionResult> {
  await requireAdmin();
  const res = await notifyAdminTelegram(
    "🔔 <b>Tes notifikasi Crestt Digital</b>\n\nBot sudah tersambung. Anda akan menerima pesan di sini setiap ada pesanan baru dan setiap pembayaran lunas.",
  );
  if (!res.ok) return { ok: false, error: res.error ?? "Gagal mengirim pesan tes." };
  return { ok: true, message: "Pesan tes terkirim. Cek Telegram Anda.", status: await getTelegramStatus() };
}

const BOT_COMMANDS = [
  { command: "menu", description: "Panel admin" },
  { command: "pesanan", description: "Pesanan yang perlu dikirim" },
  { command: "produk", description: "Kelola produk" },
  { command: "produkbaru", description: "Tambah produk" },
  { command: "crm", description: "Pelanggan CRM" },
  { command: "cari", description: "Cari pelanggan" },
  { command: "batal", description: "Batalkan langkah saat ini" },
];

/**
 * Points the bot's webhook at this site so the admin can manage orders, products and CRM from Telegram.
 * A fresh random secret is generated each time; Telegram sends it back on every call.
 */
export async function enableTelegramBotAction(): Promise<ActionResult> {
  await requireAdmin();
  const { token, chatId } = await getTelegramConfig();
  if (!token || !chatId) return { ok: false, error: "Simpan token bot dan Chat ID dulu." };

  const h = await headers();
  const host = (h.get("x-forwarded-host") ?? h.get("host") ?? "").split(",")[0].trim();
  if (!host || /^(localhost|127\.|\[::1\])|\.localhost(:|$)|\.test(:|$)/.test(host)) {
    return { ok: false, error: "Aktifkan dari situs live (https), bukan dari localhost." };
  }

  const secret = randomBytes(32).toString("hex");
  await saveSetting("telegram_webhook_secret", secret);
  const hook = await telegramApi(token, "setWebhook", {
    url: `https://${host}/api/telegram/webhook`,
    secret_token: secret,
    allowed_updates: ["message", "callback_query"],
    drop_pending_updates: true,
    max_connections: 10,
  });
  if (!hook.ok) {
    await query(`delete from site_settings where key = 'telegram_webhook_secret'`);
    return { ok: false, error: `Telegram menolak webhook: ${hook.error}` };
  }
  await telegramApi(token, "setMyCommands", {
    commands: BOT_COMMANDS,
    scope: { type: "chat", chat_id: chatId },
  });

  revalidatePath("/admin/settings");
  return {
    ok: true,
    message: "Perintah bot aktif. Buka bot di Telegram dan kirim /menu.",
    status: await getTelegramStatus(),
  };
}

export async function disableTelegramBotAction(): Promise<ActionResult> {
  await requireAdmin();
  const { token } = await getTelegramConfig();
  if (token) await telegramApi(token, "deleteWebhook", { drop_pending_updates: true });
  await query(`delete from site_settings where key = 'telegram_webhook_secret'`);
  revalidatePath("/admin/settings");
  return {
    ok: true,
    message: "Perintah bot dimatikan. Notifikasi pesanan tetap dikirim.",
    status: await getTelegramStatus(),
  };
}
