"use server";

import { revalidatePath } from "next/cache";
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
  if (!updates.ok) return { ok: false, error: `Gagal membaca pesan bot: ${updates.error}` };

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
