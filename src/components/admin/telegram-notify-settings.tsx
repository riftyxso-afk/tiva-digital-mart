"use client";

import { useState, useTransition } from "react";
import { Bell, Check, Send } from "lucide-react";
import {
  detectTelegramChatIdAction,
  disableTelegramBotAction,
  enableTelegramBotAction,
  saveTelegramSettingsAction,
  sendTelegramTestAction,
} from "@/lib/actions/telegram";
import type { TelegramStatus } from "@/lib/telegram";

export function TelegramNotifySettings({ initialStatus }: { initialStatus: TelegramStatus }) {
  const [status, setStatus] = useState(initialStatus);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function run(action: () => ReturnType<typeof sendTelegramTestAction>, onOk?: () => void) {
    startTransition(async () => {
      try {
        const res = await action();
        if (!res.ok) {
          setNotice({ tone: "error", text: res.error });
          return;
        }
        setStatus(res.status);
        setNotice({ tone: "ok", text: res.message });
        onOk?.();
      } catch {
        setNotice({ tone: "error", text: "Terjadi kesalahan. Coba lagi." });
      }
    });
  }

  function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);
    run(() => saveTelegramSettingsAction(fd), () => form.reset());
  }

  const ready = status.tokenSet && status.chatIdSet && !status.error;

  return (
    <form
      onSubmit={handleSave}
      className="rounded-[22px] border border-[#E8EBF1] bg-white p-5 shadow-[0_4px_16px_rgba(15,23,42,0.04)]"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF1FD] text-[#1B2CC1]">
            <Bell size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#18181B]">Notifikasi Pesanan via Telegram</h2>
            <p className="mt-0.5 max-w-2xl text-xs leading-5 text-[#71717A]">
              Bot mengirim pesan ke Telegram Anda setiap ada pesanan baru dan setiap pembayaran lunas.
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
            ready ? "bg-[#ECFDF5] text-[#15803D]" : "bg-[#FFFBEB] text-[#B45309]"
          }`}
        >
          {ready && <Check size={12} />}
          {ready ? "Aktif" : status.tokenSet ? "Chat ID belum diatur" : "Belum diatur"}
        </span>
      </div>

      <ol className="mt-4 list-decimal space-y-1 pl-5 text-xs leading-5 text-[#3F3F46]">
        <li>
          Di Telegram, buka <b>@BotFather</b>, kirim <code className="font-mono">/newbot</code>, lalu salin token
          yang diberikan ke kolom di bawah dan simpan.
        </li>
        <li>
          Buka bot Anda{status.botUsername ? (
            <>
              {" "}
              <a
                href={`https://t.me/${status.botUsername}`}
                target="_blank"
                rel="noreferrer"
                className="font-bold text-[#1B2CC1] hover:underline"
              >
                @{status.botUsername}
              </a>
            </>
          ) : null}{" "}
          dan kirim <code className="font-mono">/start</code>.
        </li>
        <li>
          Klik <b>Deteksi Chat ID</b>, lalu <b>Kirim Tes</b> untuk memastikan pesannya masuk.
        </li>
      </ol>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
          <span>
            Token bot {status.tokenSet ? (status.fromEnv ? "(dari env Vercel)" : "(tersimpan)") : ""}
          </span>
          <input
            name="telegram_bot_token"
            type="password"
            autoComplete="off"
            placeholder={status.tokenSet ? "(kosongkan jika tetap)" : "123456789:AA..."}
            className="input h-10 bg-[#F7F8FB] font-mono text-xs"
          />
        </label>
        <label className="grid gap-1 text-[11px] font-semibold text-[#71717A]">
          <span>Chat ID admin {status.chatIdSet ? "(tersimpan)" : ""}</span>
          <input
            name="telegram_admin_chat_id"
            inputMode="numeric"
            autoComplete="off"
            placeholder={status.chatIdSet ? "(kosongkan jika tetap)" : "Isi otomatis lewat Deteksi Chat ID"}
            className="input h-10 bg-[#F7F8FB] font-mono text-xs"
          />
        </label>
      </div>

      {status.error && (
        <p className="mt-3 text-xs font-semibold text-[#B91C1C]">Token tersimpan tapi ditolak Telegram: {status.error}</p>
      )}
      {notice && (
        <p
          role="status"
          className={`mt-3 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
            notice.tone === "ok"
              ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#15803D]"
              : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
          }`}
        >
          {notice.text}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="pressable h-10 rounded-xl bg-[#18181B] px-5 text-xs font-bold text-white hover:bg-[#27272A] disabled:opacity-50"
        >
          Simpan
        </button>
        <button
          type="button"
          disabled={isPending || !status.tokenSet}
          onClick={() => run(detectTelegramChatIdAction)}
          className="pressable h-10 rounded-xl border border-[#E8EBF1] bg-white px-4 text-xs font-bold text-[#18181B] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1] disabled:opacity-50"
        >
          Deteksi Chat ID
        </button>
        <button
          type="button"
          disabled={isPending || !status.tokenSet || !status.chatIdSet}
          onClick={() => run(sendTelegramTestAction)}
          className="pressable inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E8EBF1] bg-white px-4 text-xs font-bold text-[#18181B] hover:border-[#1B2CC1]/40 hover:text-[#1B2CC1] disabled:opacity-50"
        >
          <Send size={13} />
          <span>Kirim Tes</span>
        </button>
      </div>

      <div className="mt-5 border-t border-[#EEF0F4] pt-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#18181B]">Panel admin di Telegram</p>
            <p className="mt-0.5 max-w-2xl text-[11px] leading-5 text-[#71717A]">
              Kelola pesanan (setujui bayar, kirim produk, ubah status, hapus), produk (tambah, ubah harga/stok/gambar,
              aktif/nonaktif, hapus), dan pelanggan CRM langsung dari chat bot. Hanya chat admin di atas yang dilayani.
              Setelah aktif, kirim <code className="font-mono">/menu</code> ke bot.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ${
              status.commandsActive ? "bg-[#ECFDF5] text-[#15803D]" : "bg-[#F4F4F5] text-[#52525B]"
            }`}
          >
            {status.commandsActive ? "Aktif" : "Nonaktif"}
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {status.commandsActive ? (
            <button
              type="button"
              disabled={isPending}
              onClick={() => run(disableTelegramBotAction)}
              className="pressable h-10 rounded-xl border border-[#E8EBF1] bg-white px-4 text-xs font-bold text-[#B91C1C] hover:border-[#FECACA] hover:bg-[#FEF2F2] disabled:opacity-50"
            >
              Matikan perintah bot
            </button>
          ) : (
            <button
              type="button"
              disabled={isPending || !ready}
              onClick={() => run(enableTelegramBotAction)}
              className="pressable h-10 rounded-xl bg-[#1B2CC1] px-5 text-xs font-bold text-white hover:bg-[#16239E] disabled:opacity-50"
            >
              Aktifkan perintah bot
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
