"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bot,
  CheckCircle2,
  Headphones,
  MessageSquare,
  Radio,
  Search,
  Send,
  Sparkles,
  UserRound,
} from "lucide-react";
import type { ChatMessage, ChatSession } from "@/types/store";

const statusBadge: Record<string, { label: string; bg: string; fg: string }> = {
  waiting_admin: { label: "Butuh Admin", bg: "bg-[#FEF2F2]", fg: "text-[#B91C1C]" },
  active_admin: { label: "Live Admin", bg: "bg-[#ECFDF5]", fg: "text-[#15803D]" },
  open: { label: "Mode AI", bg: "bg-[#EEF1FD]", fg: "text-[#1B2CC1]" },
  closed: { label: "Selesai", bg: "bg-[#F0F2F7]", fg: "text-[#71717A]" },
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export function LiveChatWorkspace({
  initialSessions,
  initialMessages,
}: {
  initialSessions: ChatSession[];
  initialMessages: ChatMessage[];
}) {
  const [sessions, setSessions] = useState<ChatSession[]>(initialSessions);
  const [selectedId, setSelectedId] = useState<string>(initialSessions[0]?.id ?? "");
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [filter, setFilter] = useState<"all" | "waiting" | "ai" | "closed">("all");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [streamConnected, setStreamConnected] = useState(false);
  const [loadingThread, setLoadingThread] = useState(false);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const selectedIdRef = useRef(selectedId);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, selectedId]);

  // Realtime Admin SSE stream
  useEffect(() => {
    const es = new EventSource("/api/admin/chat/stream");
    es.onopen = () => setStreamConnected(true);
    es.onerror = () => setStreamConnected(false);

    es.addEventListener("sessions", (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as { sessions: ChatSession[] };
        setSessions(data.sessions);
      } catch {}
    });

    es.addEventListener("message", (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as {
          sessionId: string;
          message: ChatMessage;
          session: ChatSession;
        };
        setSessions((prev) => {
          const exists = prev.some((s) => s.id === data.session.id);
          const next = exists
            ? prev.map((s) => (s.id === data.session.id ? data.session : s))
            : [data.session, ...prev];
          return [...next].sort(
            (a, b) => new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime(),
          );
        });
        if (selectedIdRef.current === data.sessionId) {
          setMessages((prev) => (prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]));
        }
      } catch {}
    });

    es.addEventListener("session_update", (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as { session: ChatSession };
        setSessions((prev) => prev.map((s) => (s.id === data.session.id ? data.session : s)));
      } catch {}
    });

    return () => {
      es.close();
      setStreamConnected(false);
    };
  }, []);

  async function selectSession(session: ChatSession) {
    setSelectedId(session.id);
    setLoadingThread(true);
    try {
      const res = await fetch(`/api/admin/chat/sessions?sessionId=${encodeURIComponent(session.id)}`);
      const data = (await res.json()) as {
        ok?: boolean;
        sessions?: ChatSession[];
        messages?: ChatMessage[];
      };
      if (data.ok) {
        if (data.sessions) setSessions(data.sessions);
        if (data.messages) setMessages(data.messages);
      }
    } finally {
      setLoadingThread(false);
    }
  }

  async function sendReply(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedId || !draft.trim() || sending) return;
    const content = draft.trim();
    setDraft("");
    setSending(true);
    try {
      const res = await fetch("/api/admin/chat/reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: selectedId, content }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: ChatMessage;
        session?: ChatSession;
      };
      if (data.ok && data.message && data.session) {
        setMessages((prev) => (prev.some((m) => m.id === data.message!.id) ? prev : [...prev, data.message!]));
        setSessions((prev) => prev.map((s) => (s.id === data.session!.id ? data.session! : s)));
      }
    } finally {
      setSending(false);
    }
  }

  async function patchSession(patch: { mode?: "ai" | "human"; status?: "open" | "active_admin" | "closed" }) {
    if (!selectedId) return;
    const res = await fetch("/api/admin/chat/sessions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: selectedId, ...patch }),
    });
    const data = (await res.json()) as { ok?: boolean; session?: ChatSession };
    if (data.ok && data.session) {
      setSessions((prev) => prev.map((s) => (s.id === data.session!.id ? data.session! : s)));
    }
  }

  const selectedSession = useMemo(
    () => sessions.find((s) => s.id === selectedId) ?? sessions[0] ?? null,
    [sessions, selectedId],
  );

  const filteredSessions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sessions.filter((s) => {
      if (filter === "waiting" && s.status !== "waiting_admin" && s.status !== "active_admin") return false;
      if (filter === "ai" && s.mode !== "ai") return false;
      if (filter === "closed" && s.status !== "closed") return false;
      if (
        q &&
        !s.customer_name.toLowerCase().includes(q) &&
        !(s.customer_phone ?? "").toLowerCase().includes(q) &&
        !(s.customer_email ?? "").toLowerCase().includes(q) &&
        !(s.last_message_preview ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [sessions, filter, search]);

  const waitingCount = sessions.filter((s) => s.status === "waiting_admin").length;
  const totalUnread = sessions.reduce((sum, s) => sum + s.unread_admin_count, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#18181B] sm:text-[28px]">
            CS AI &amp; Live Chat Realtime
          </h1>
          <p className="mt-1 text-sm text-[#71717A]">
            Pantau percakapan Gemini CS AI, ambil alih chat pelanggan secara langsung, dan balas secara realtime.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold ${
              streamConnected ? "bg-[#ECFDF5] text-[#15803D]" : "bg-[#FFFBEB] text-[#B45309]"
            }`}
          >
            <Radio size={13} className={streamConnected ? "animate-pulse" : ""} />
            <span>{streamConnected ? "SSE Realtime Terhubung" : "Menghubungkan..."}</span>
          </span>
          {waitingCount > 0 && (
            <span className="rounded-full bg-[#FEF2F2] px-3 py-1.5 text-xs font-bold text-[#B91C1C]">
              {waitingCount} Butuh Admin
            </span>
          )}
          {totalUnread > 0 && (
            <span className="rounded-full bg-[#EEF1FD] px-3 py-1.5 text-xs font-bold text-[#1B2CC1]">
              {totalUnread} Belum Dibaca
            </span>
          )}
        </div>
      </div>

      {/* Main Split Inbox (Mobile switches cleanly between List and Thread; Desktop xl+ side-by-side) */}
      <div className="grid min-h-[560px] gap-4 xl:min-h-[620px] xl:grid-cols-[360px_1fr]">
        {/* Left: Conversation List */}
        <div
          className={`flex flex-col rounded-[22px] border border-[#E8EBF1] bg-white p-4 shadow-[0_4px_16px_rgba(15,23,42,0.04)] ${
            mobileShowThread ? "hidden xl:flex" : "flex"
          }`}
        >
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A1A1AA]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, WA, atau isi pesan..."
              className="h-10 w-full rounded-full border border-[#E8EBF1] bg-[#F7F8FB] pl-9 pr-4 text-xs outline-none focus:border-[#1B2CC1] focus:bg-white"
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {(
              [
                ["all", `Semua (${sessions.length})`],
                ["waiting", `Live / Antre (${sessions.filter((s) => s.mode === "human").length})`],
                ["ai", "CS AI"],
                ["closed", "Selesai"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`pressable rounded-full px-3 py-1 text-[11px] font-bold ${
                  filter === key ? "bg-[#18181B] text-white" : "bg-[#F4F5F8] text-[#3F3F46] hover:bg-[#EEF1FD] hover:text-[#1B2CC1]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
            {filteredSessions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E8EBF1] py-12 text-center text-xs text-[#71717A]">
                Belum ada percakapan chat. Chat pengunjung dari storefront akan muncul otomatis di sini.
              </div>
            ) : (
              filteredSessions.map((s) => {
                const active = selectedSession?.id === s.id;
                const badge = statusBadge[s.status] ?? statusBadge.open;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setMobileShowThread(true);
                      void selectSession(s);
                    }}
                    className={`w-full rounded-2xl border p-3.5 text-left transition-colors ${
                      active ? "border-[#D2DBFA] bg-[#EEF1FD]/75" : "border-[#E8EBF1] bg-white hover:bg-[#FAFBFD]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-[#18181B]">{s.customer_name}</p>
                        <p className="truncate text-[10px] text-[#71717A]">
                          {s.customer_phone || s.customer_email || "Pengunjung Web"}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.bg} ${badge.fg}`}>
                          {badge.label}
                        </span>
                        <span className="text-[10px] text-[#A1A1AA] tabular-nums">{formatTime(s.last_message_at)}</span>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <p className="line-clamp-1 text-[11px] text-[#52525B]">
                        {s.last_message_preview || "Memulai percakapan..."}
                      </p>
                      {s.unread_admin_count > 0 && (
                        <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#1B2CC1] px-1.5 text-[10px] font-extrabold text-white">
                          {s.unread_admin_count}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Active Chat Thread */}
        <div
          className={`flex flex-col overflow-hidden rounded-[22px] border border-[#E8EBF1] bg-white shadow-[0_4px_16px_rgba(15,23,42,0.04)] ${
            mobileShowThread ? "flex" : "hidden xl:flex"
          }`}
        >
          {selectedSession ? (
            <>
              {/* Thread Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8EBF1] px-4 py-3.5 sm:px-5 sm:py-4">
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    aria-label="Kembali ke daftar chat"
                    className="pressable flex h-9 w-9 items-center justify-center rounded-full border border-[#E8EBF1] bg-[#F7F8FB] text-[#18181B] xl:hidden"
                  >
                    <ArrowLeft size={16} />
                  </button>
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EEF1FD] text-[#1B2CC1]">
                    <UserRound size={18} />
                  </span>
                  <div>
                    <h2 className="text-sm font-extrabold text-[#18181B]">{selectedSession.customer_name}</h2>
                    <p className="text-xs text-[#71717A]">
                      {selectedSession.customer_phone || selectedSession.customer_email || selectedSession.session_token.slice(0, 16)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedSession.mode === "ai" ? (
                    <button
                      type="button"
                      onClick={() => void patchSession({ mode: "human", status: "active_admin" })}
                      className="pressable inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1B2CC1] px-4 text-xs font-bold text-white hover:bg-[#142094]"
                    >
                      <Headphones size={13} />
                      <span>Ambil Alih Live Chat</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void patchSession({ mode: "ai", status: "open" })}
                      className="pressable inline-flex h-9 items-center gap-1.5 rounded-full border border-[#D2DBFA] bg-[#EEF1FD] px-3.5 text-xs font-bold text-[#1B2CC1] hover:bg-[#D2DBFA]"
                    >
                      <Bot size={13} />
                      <span>Kembalikan ke Gemini AI</span>
                    </button>
                  )}

                  {selectedSession.status !== "closed" && (
                    <button
                      type="button"
                      onClick={() => void patchSession({ status: "closed" })}
                      className="pressable inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E8EBF1] bg-white px-3.5 text-xs font-bold text-[#3F3F46] hover:border-[#16A34A] hover:text-[#15803D]"
                    >
                      <CheckCircle2 size={13} />
                      <span>Tandai Selesai</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Messages Feed */}
              <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-[#F8F9FC] p-5">
                {loadingThread ? (
                  <p className="text-center text-xs text-[#71717A]">Memuat riwayat percakapan...</p>
                ) : (
                  messages.map((msg) => {
                    if (msg.sender_role === "system") {
                      return (
                        <div key={msg.id} className="flex justify-center">
                          <span className="rounded-full border border-[#D2DBFA] bg-[#EEF1FD] px-3 py-1 text-[11px] font-semibold text-[#1B2CC1]">
                            {msg.content}
                          </span>
                        </div>
                      );
                    }

                    const isAdmin = msg.sender_role === "admin";
                    const isAi = msg.sender_role === "ai";
                    const alignRight = isAdmin || isAi;

                    return (
                      <div key={msg.id} className={`flex flex-col ${alignRight ? "items-end" : "items-start"}`}>
                        <span className="mb-1 flex items-center gap-1 px-1 text-[10px] font-bold text-[#71717A]">
                          {isAi && <Sparkles size={10} className="text-[#1B2CC1]" />}
                          {isAdmin && <Headphones size={10} className="text-[#16A34A]" />}
                          <span>
                            {isAdmin
                              ? msg.sender_name || "Admin"
                              : isAi
                                ? "Crestt CS AI (Gemini)"
                                : msg.sender_name || selectedSession.customer_name}
                          </span>
                          <span>· {formatTime(msg.created_at)}</span>
                        </span>
                        <div
                          className={`max-w-[78%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-xs leading-5 shadow-xs ${
                            isAdmin
                              ? "rounded-br-sm bg-[#1B2CC1] text-white"
                              : isAi
                                ? "rounded-br-sm border border-[#D2DBFA] bg-[#EEF1FD] text-[#18181B]"
                                : "rounded-bl-sm border border-[#E5E7EB] bg-white text-[#18181B]"
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Admin Reply Composer */}
              <form onSubmit={sendReply} className="flex items-center gap-2.5 border-t border-[#E8EBF1] bg-white p-4">
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Tulis balasan langsung ke pelanggan (otomatis masuk mode Live Admin)..."
                  className="h-11 flex-1 rounded-xl border border-[#D7DCE6] bg-[#F8F9FC] px-4 text-xs text-[#18181B] outline-none focus:border-[#1B2CC1] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="pressable inline-flex h-11 items-center gap-2 rounded-xl bg-[#1B2CC1] px-5 text-xs font-bold text-white hover:bg-[#142094] disabled:opacity-50"
                >
                  <Send size={14} />
                  <span>Kirim Balasan</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEF1FD] text-[#1B2CC1]">
                <MessageSquare size={26} />
              </div>
              <p className="mt-4 text-base font-extrabold text-[#18181B]">Inbox Live Chat Masih Kosong</p>
              <p className="mt-1 max-w-sm text-xs leading-5 text-[#71717A]">
                Saat pengunjung mengirim pesan lewat widget CS AI &amp; Live Chat di storefront, percakapan akan tampil secara realtime di sini.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
