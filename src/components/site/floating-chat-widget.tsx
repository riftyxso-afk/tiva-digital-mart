"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  Bot,
  Headphones,
  Menu,
  MessageCircle,
  MessageSquarePlus,
  MessageSquareText,
  MoreVertical,
  PackageSearch,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { TypingDots } from "@/components/chat/typing-dots";
import { whatsappUrl } from "@/lib/whatsapp";
import type { ChatMessage, ChatSession } from "@/types/store";

const STORAGE_TOKEN_KEY = "tiva_chat_session_token_v1";

const TRENDING_PROMPTS = [
  { label: "Cara lacak pesanan & status order saya?", action: "send" as const },
  { label: "Metode bayar QRIS, GoPay & ShopeePay?", action: "send" as const },
  { label: "Produk digital paling laris & promo hari ini?", action: "send" as const },
  { label: "Cara klaim akun, password, 2FA & file .txt?", action: "send" as const },
  { label: "Hubungkan saya ke Admin Live Chat realtime", action: "handoff" as const },
];

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={idx} className="rounded bg-black/10 px-1 py-0.5 font-mono text-[11px]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function formatClock(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export function FloatingChatWidget({ adminWhatsApp }: { adminWhatsApp?: string }) {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [showDrawer, setShowDrawer] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [optimisticPrompt, setOptimisticPrompt] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const [unreadBadge, setUnreadBadge] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const openRef = useRef(open);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  // Allow any button (e.g. Navbar "CS AI") to open the bottom-right popup
  useEffect(() => {
    const onOpenChat = () => {
      setOpen(true);
      setUnreadBadge(0);
    };
    window.addEventListener("tiva-open-chat", onOpenChat);
    return () => window.removeEventListener("tiva-open-chat", onOpenChat);
  }, []);

  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, open, sending, optimisticPrompt]);

  // Initialize session when chat opens (or if returning visitor already has a token)
  useEffect(() => {
    const savedToken = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_TOKEN_KEY) : null;
    if (!open && !savedToken) return;
    if (session) return;

    let cancelled = false;
    fetch("/api/chat/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionToken: savedToken || undefined }),
    })
      .then((res) => res.json())
      .then((data: { ok?: boolean; session?: ChatSession; messages?: ChatMessage[] }) => {
        if (cancelled || !data.ok || !data.session) return;
        window.localStorage.setItem(STORAGE_TOKEN_KEY, data.session.session_token);
        setSession(data.session);
        setMessages(data.messages ?? []);
        if (data.session.customer_name && data.session.customer_name !== "Pengunjung") {
          setCustomerName(data.session.customer_name);
        }
        if (data.session.customer_phone) {
          setCustomerPhone(data.session.customer_phone);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [open, session]);

  // Subscribe to realtime Server-Sent Events stream
  useEffect(() => {
    if (!session?.session_token) return;
    const es = new EventSource(`/api/chat/stream?token=${encodeURIComponent(session.session_token)}`);

    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);

    es.addEventListener("init", (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as {
          session: ChatSession;
          messages: ChatMessage[];
        };
        setSession(data.session);
        setMessages(data.messages);
      } catch {}
    });

    es.addEventListener("message", (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as {
          message: ChatMessage;
          session: ChatSession;
        };
        setSession(data.session);
        setMessages((prev) => (prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]));
        if (!openRef.current && (data.message.sender_role === "admin" || data.message.sender_role === "ai")) {
          setUnreadBadge((n) => n + 1);
        }
      } catch {}
    });

    es.addEventListener("session", (event) => {
      try {
        const data = JSON.parse((event as MessageEvent).data) as { session: ChatSession };
        setSession(data.session);
      } catch {}
    });

    return () => {
      es.close();
      setConnected(false);
    };
  }, [session?.session_token]);

  async function ensureSession(forceNew = false): Promise<ChatSession | null> {
    if (!forceNew && session) return session;
    const savedToken = forceNew ? null : window.localStorage.getItem(STORAGE_TOKEN_KEY);
    const res = await fetch("/api/chat/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionToken: savedToken || undefined,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; session?: ChatSession; messages?: ChatMessage[] };
    if (data.ok && data.session) {
      window.localStorage.setItem(STORAGE_TOKEN_KEY, data.session.session_token);
      setSession(data.session);
      setMessages(data.messages ?? []);
      return data.session;
    }
    return null;
  }

  async function handleNewChat() {
    if (sending) return;
    setShowMoreMenu(false);
    setOptimisticPrompt(null);
    window.localStorage.removeItem(STORAGE_TOKEN_KEY);
    await ensureSession(true);
  }

  async function sendMessage(text?: string) {
    const content = (text ?? draft).trim();
    if (!content || sending) return;
    setSending(true);
    setDraft("");
    setOptimisticPrompt(content);

    try {
      const active = await ensureSession();
      if (!active) return;

      const res = await fetch("/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionToken: active.session_token,
          content,
          customerName: customerName.trim() || undefined,
          customerPhone: customerPhone.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        session?: ChatSession;
        newMessages?: ChatMessage[];
      };
      if (data.ok && data.session) {
        setSession(data.session);
        if (data.newMessages?.length) {
          setMessages((prev) => {
            const existing = new Set(prev.map((m) => m.id));
            return [...prev, ...data.newMessages!.filter((m) => !existing.has(m.id))];
          });
        }
      }
    } finally {
      setOptimisticPrompt(null);
      setSending(false);
    }
  }

  async function switchMode(action: "handoff_admin" | "resume_ai") {
    if (sending) return;
    setShowMoreMenu(false);
    setSending(true);
    try {
      const active = await ensureSession();
      if (!active) return;
      const res = await fetch("/api/chat/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionToken: active.session_token,
          action,
          customerName: customerName.trim() || undefined,
          customerPhone: customerPhone.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        session?: ChatSession;
        messages?: ChatMessage[];
      };
      if (data.ok && data.session) {
        setSession(data.session);
        if (data.messages) setMessages(data.messages);
      }
    } finally {
      setSending(false);
    }
  }

  const isHumanMode = session?.mode === "human";
  const hasConversation =
    messages.some((m) => m.sender_role === "customer" || m.sender_role === "admin") || Boolean(optimisticPrompt);
  const waHref = whatsappUrl(undefined, adminWhatsApp);

  return (
    <div
      className={`fixed z-50 flex flex-col items-end gap-2.5 pb-[env(safe-area-inset-bottom)] ${
        open ? "inset-x-3 bottom-3 sm:inset-x-auto sm:bottom-5 sm:right-5" : "bottom-4 right-4 sm:bottom-5 sm:right-5"
      }`}
    >
      {open && (
        <section
          aria-label="Crestt CS AI dan Live Chat"
          className="tdm-pop relative flex h-[min(600px,calc(100dvh-5.5rem))] w-full flex-col overflow-hidden rounded-[26px] border border-[#E8EBF1] bg-white shadow-[0_24px_64px_-8px_rgba(15,23,42,0.24)] sm:w-[400px] sm:rounded-[30px]"
        >
          {/* Clean Super Finance AI style Top Bar */}
          <header className="relative z-20 flex items-center justify-between gap-2 px-5 pb-3.5 pt-5">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  setShowDrawer((v) => !v);
                }}
                aria-label="Profil dan pintasan"
                className="pressable flex h-9 w-9 items-center justify-center rounded-xl text-[#0F172A] hover:bg-[#F4F6FA]"
              >
                {showDrawer ? <X size={18} /> : <Menu size={19} strokeWidth={2.2} />}
              </button>
              <div>
                <h2 className="text-[17px] font-extrabold tracking-tight text-[#0F172A] leading-tight">
                  {isHumanMode ? "Admin Live Chat" : "Crestt CS AI"}
                </h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-[10.5px] font-semibold text-[#64748B]">
                  <span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-[#16A34A]" : "bg-[#F59E0B]"}`} />
                  <span>
                    {isHumanMode
                      ? session?.status === "active_admin"
                        ? "Admin online · Realtime"
                        : "Antrean Admin · Realtime"
                      : "Gemini AI · Realtime"}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleNewChat()}
                disabled={sending}
                title="Mulai chat baru"
                aria-label="Mulai chat baru"
                className="pressable flex h-10 w-11 items-center justify-center rounded-[13px] bg-[#1B2CC1] text-white shadow-[0_6px_16px_rgba(27,44,193,0.26)] hover:bg-[#142094] disabled:opacity-60"
              >
                <MessageSquarePlus size={17} strokeWidth={2.2} />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setShowDrawer(false);
                    setShowMoreMenu((v) => !v);
                  }}
                  aria-label="Opsi chat"
                  className="pressable flex h-10 w-10 items-center justify-center rounded-[13px] border border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                  <MoreVertical size={17} />
                </button>

                {showMoreMenu && (
                  <div className="tdm-pop absolute right-0 top-12 z-30 w-52 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-[0_18px_40px_rgba(15,23,42,0.16)]">
                    {isHumanMode ? (
                      <button
                        type="button"
                        onClick={() => void switchMode("resume_ai")}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-[#0F172A] hover:bg-[#F4F6FA]"
                      >
                        <Bot size={14} className="text-[#1B2CC1]" />
                        <span>Kembali ke CS AI</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void switchMode("handoff_admin")}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-[#1B2CC1] hover:bg-[#EEF1FD]"
                      >
                        <Headphones size={14} />
                        <span>Hubungkan Admin Live</span>
                      </button>
                    )}

                    <Link
                      href="/track-order"
                      onClick={() => {
                        setShowMoreMenu(false);
                        setOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#0F172A] hover:bg-[#F4F6FA]"
                    >
                      <PackageSearch size={14} className="text-[#64748B]" />
                      <span>Track Order</span>
                    </Link>

                    <a
                      href={waHref}
                      target="_blank"
                      rel="noreferrer"
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[#15803D] hover:bg-[#ECFDF5]"
                    >
                      <MessageCircle size={14} />
                      <span>WhatsApp Admin</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        setShowMoreMenu(false);
                        setOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#64748B] hover:bg-[#F4F6FA]"
                    >
                      <X size={14} />
                      <span>Tutup Jendela</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* Optional Customer Identity Drawer */}
          {showDrawer && (
            <div className="tdm-slide-in border-y border-[#EEF1F6] bg-[#F8FAFC] px-5 py-3">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#0F172A]">
                <UserRound size={12} className="text-[#1B2CC1]" />
                <span>Identitas Pembeli (opsional)</span>
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <input
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama kamu"
                  className="h-8 rounded-lg border border-[#D7DCE6] bg-white px-2.5 text-xs outline-none focus:border-[#1B2CC1]"
                />
                <input
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="No. WhatsApp"
                  className="h-8 rounded-lg border border-[#D7DCE6] bg-white px-2.5 font-mono text-xs outline-none focus:border-[#1B2CC1]"
                />
              </div>
            </div>
          )}

          {/* Body: Trending Starter OR Live Conversation */}
          <div ref={listRef} className="flex flex-1 flex-col overflow-y-auto px-5 pb-3 pt-1">
            {!hasConversation ? (
              <div className="mt-auto space-y-2.5 pb-2 pt-8">
                <p className="text-[13px] font-semibold text-[#1E293B]">Trending</p>
                <div className="flex flex-col items-start gap-2">
                  {TRENDING_PROMPTS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      disabled={sending}
                      onClick={() =>
                        item.action === "handoff"
                          ? void switchMode("handoff_admin")
                          : void sendMessage(item.label)
                      }
                      className="pressable max-w-full rounded-2xl bg-[#F1F5F9] px-4 py-2.5 text-left text-[13px] font-semibold leading-snug text-[#1B2CC1] transition-colors hover:bg-[#E6EEFF] disabled:opacity-60 sm:rounded-full sm:text-[12.5px]"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3 py-2">
                {messages.map((msg) => {
                  if (msg.sender_role === "system") {
                    return (
                      <div key={msg.id} className="flex justify-center">
                        <span className="rounded-full bg-[#EEF1FD] px-3 py-1 text-center text-[10.5px] font-bold text-[#1B2CC1]">
                          {msg.content}
                        </span>
                      </div>
                    );
                  }

                  const isMine = msg.sender_role === "customer";
                  const isAdmin = msg.sender_role === "admin";
                  const mentionsTrack = /track|lacak|order|tdm-|pesanan/i.test(msg.content);

                  return (
                    <div
                      key={msg.id}
                      className={`tdm-fade-up flex flex-col ${isMine ? "items-end" : "items-start"}`}
                    >
                      {!isMine && (
                        <span className="mb-1 flex items-center gap-1 px-1 text-[10px] font-bold text-[#64748B]">
                          {isAdmin ? (
                            <>
                              <Headphones size={10} className="text-[#16A34A]" />
                              <span className="text-[#15803D]">{msg.sender_name || "Admin Crestt"}</span>
                            </>
                          ) : (
                            <>
                              <Sparkles size={10} className="text-[#1B2CC1]" />
                              <span className="text-[#1B2CC1]">{msg.sender_name || "Crestt CS AI"}</span>
                            </>
                          )}
                          <span className="font-medium text-[#94A3B8]">· {formatClock(msg.created_at)}</span>
                        </span>
                      )}

                      <div
                        className={`max-w-[88%] whitespace-pre-wrap text-xs leading-5 ${
                          isMine
                            ? "rounded-[18px] rounded-br-[5px] bg-[#1B2CC1] px-3.5 py-2.5 font-medium text-white shadow-[0_4px_14px_rgba(27,44,193,0.18)]"
                            : isAdmin
                              ? "rounded-[18px] rounded-bl-[5px] border border-[#BBF7D0] bg-[#ECFDF5] px-3.5 py-2.5 text-[#14532D]"
                              : "rounded-[18px] rounded-bl-[5px] border border-[#E8EBF1] bg-[#F8FAFC] px-3.5 py-2.5 text-[#1E293B]"
                        }`}
                      >
                        {renderFormattedText(msg.content)}

                        {!isMine && !isAdmin && mentionsTrack && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            <Link
                              href="/track-order"
                              onClick={() => setOpen(false)}
                              className="pressable inline-flex items-center gap-1 rounded-full bg-[#1B2CC1] px-3 py-1 text-[10.5px] font-bold text-white hover:bg-[#142094]"
                            >
                              <PackageSearch size={11} />
                              <span>Track Order →</span>
                            </Link>
                            {!isHumanMode && (
                              <button
                                type="button"
                                onClick={() => void switchMode("handoff_admin")}
                                className="pressable inline-flex items-center gap-1 rounded-full bg-[#EEF1FD] px-3 py-1 text-[10.5px] font-bold text-[#1B2CC1] hover:bg-[#DCE2F8]"
                              >
                                <Headphones size={11} />
                                <span>Admin Live</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {optimisticPrompt &&
                  !messages.some((m) => m.sender_role === "customer" && m.content === optimisticPrompt) && (
                    <div className="tdm-fade-up flex justify-end">
                      <div className="max-w-[88%] rounded-[18px] rounded-br-[5px] bg-[#1B2CC1] px-3.5 py-2.5 text-xs font-medium text-white">
                        {optimisticPrompt}
                      </div>
                    </div>
                  )}

                {/* Animated Bouncing 3-Dots AI Loader */}
                {sending && (
                  <div className="tdm-fade-up flex items-center gap-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#DCE2F8] bg-[#EEF1FD] text-[#1B2CC1]">
                      {isHumanMode ? <Headphones size={12} /> : <Sparkles size={12} />}
                    </div>
                    <div className="inline-flex items-center rounded-[18px] rounded-bl-[5px] border border-[#E8EBF1] bg-[#F3F5F9] px-4 py-2">
                      <TypingDots
                        variant="primary"
                        size="md"
                        label={isHumanMode ? "Mengirim ke admin live" : "Crestt CS AI sedang menyiapkan jawaban"}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom Floating Pill Composer */}
          <div className="px-5 pb-5 pt-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="flex items-center gap-1.5 rounded-full bg-[#F3F5F9] py-1.5 pl-4 pr-1.5 ring-1 ring-transparent transition-all focus-within:bg-white focus-within:ring-[#1B2CC1]/30"
            >
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={sending}
                placeholder={
                  isHumanMode ? "Tulis pesan ke Admin Live..." : "Ada yang bisa Crestt CS AI bantu?"
                }
                className="h-9 flex-1 bg-transparent text-base text-[#0F172A] outline-none placeholder:text-[#64748B] disabled:opacity-60 sm:text-[13px]"
              />
              <button
                type="button"
                onClick={() => void switchMode(isHumanMode ? "resume_ai" : "handoff_admin")}
                disabled={sending}
                title={isHumanMode ? "Kembali ke CS AI" : "Hubungkan Admin Live"}
                aria-label={isHumanMode ? "Kembali ke CS AI" : "Hubungkan Admin Live"}
                className={`pressable flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                  isHumanMode ? "bg-[#ECFDF5] text-[#15803D]" : "text-[#334155] hover:bg-white hover:text-[#1B2CC1]"
                }`}
              >
                {isHumanMode ? <Bot size={16} /> : <Headphones size={16} />}
              </button>
              <button
                type="submit"
                disabled={!draft.trim() || sending}
                aria-label="Kirim pesan"
                className="pressable flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1B2CC1] text-white shadow-[0_4px_12px_rgba(27,44,193,0.28)] hover:bg-[#142094] disabled:bg-[#94A3B8] disabled:shadow-none"
              >
                {sending ? <TypingDots variant="light" size="sm" /> : <ArrowUp size={16} strokeWidth={2.5} />}
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Floating Bottom-Right Trigger Button */}
      <button
        type="button"
        onClick={() => {
          setOpen((v) => {
            const next = !v;
            if (next) setUnreadBadge(0);
            return next;
          });
        }}
        className="pressable relative inline-flex h-12 items-center gap-2.5 rounded-full bg-[#1B2CC1] pl-2 pr-4 text-sm font-bold text-white shadow-[0_12px_28px_rgba(27,44,193,0.34)] hover:bg-[#16239E]"
      >
        <span className="relative flex h-8 w-8 overflow-hidden rounded-full border border-white/40 bg-white">
          <Image
            src="/images/mascot-helper.jpg"
            alt="Crestt CS AI"
            width={32}
            height={32}
            unoptimized
            className="h-full w-full object-cover"
          />
        </span>
        <span className="flex items-center gap-1.5">
          <MessageSquareText size={16} />
          <span>{open ? "Tutup Chat" : "Crestt CS AI"}</span>
        </span>
        {unreadBadge > 0 && !open && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-extrabold text-white">
            {unreadBadge}
          </span>
        )}
      </button>
    </div>
  );
}
