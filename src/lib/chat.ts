import { randomBytes } from "node:crypto";
import { emitChatEvent } from "@/lib/chat-bus";
import { isUuid, query, queryOne, toIsoString } from "@/lib/db";
import type {
  ChatMessage,
  ChatSenderRole,
  ChatSession,
  ChatSessionMode,
  ChatSessionStatus,
} from "@/types/store";

export function mapChatSession(row: Record<string, unknown>): ChatSession {
  return {
    id: String(row.id),
    session_token: String(row.session_token),
    user_id: row.user_id ? String(row.user_id) : null,
    customer_name: String(row.customer_name || "Pengunjung"),
    customer_email: row.customer_email ? String(row.customer_email) : null,
    customer_phone: row.customer_phone ? String(row.customer_phone) : null,
    mode: (row.mode as ChatSessionMode) || "ai",
    status: (row.status as ChatSessionStatus) || "open",
    unread_admin_count: Number(row.unread_admin_count ?? 0),
    unread_customer_count: Number(row.unread_customer_count ?? 0),
    last_message_preview: row.last_message_preview ? String(row.last_message_preview) : null,
    last_message_at: toIsoString(row.last_message_at),
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
}

export function mapChatMessage(row: Record<string, unknown>): ChatMessage {
  return {
    id: String(row.id),
    session_id: String(row.session_id),
    sender_role: row.sender_role as ChatSenderRole,
    sender_name: row.sender_name ? String(row.sender_name) : null,
    content: String(row.content),
    created_at: toIsoString(row.created_at),
  };
}

export function createSessionToken() {
  return `chat_${randomBytes(18).toString("hex")}`;
}

export async function getChatSessionByToken(token: string): Promise<ChatSession | null> {
  if (!token.trim()) return null;
  const row = await queryOne<Record<string, unknown>>(
    `select * from chat_sessions where session_token = $1 limit 1`,
    [token.trim()],
  );
  return row ? mapChatSession(row) : null;
}

export async function getChatSessionById(id: string): Promise<ChatSession | null> {
  if (!isUuid(id)) return null;
  const row = await queryOne<Record<string, unknown>>(
    `select * from chat_sessions where id = $1 limit 1`,
    [id],
  );
  return row ? mapChatSession(row) : null;
}

export async function getOrCreateChatSession(input: {
  sessionToken?: string | null;
  userId?: string | null;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
}): Promise<{ session: ChatSession; created: boolean }> {
  if (input.sessionToken) {
    const existing = await getChatSessionByToken(input.sessionToken);
    if (existing) {
      const needsProfileUpdate =
        (input.customerName && input.customerName.trim() && existing.customer_name === "Pengunjung") ||
        (input.customerEmail && !existing.customer_email) ||
        (input.customerPhone && !existing.customer_phone) ||
        (input.userId && !existing.user_id);

      if (needsProfileUpdate) {
        const updated = await queryOne<Record<string, unknown>>(
          `update chat_sessions
           set user_id = coalesce($1, user_id),
               customer_name = case when customer_name = 'Pengunjung' and $2 is not null then $2 else customer_name end,
               customer_email = coalesce($3, customer_email),
               customer_phone = coalesce($4, customer_phone)
           where id = $5
           returning *`,
          [
            input.userId || null,
            input.customerName?.trim() || null,
            input.customerEmail?.trim() || null,
            input.customerPhone?.trim() || null,
            existing.id,
          ],
        );
        if (updated) return { session: mapChatSession(updated), created: false };
      }
      return { session: existing, created: false };
    }
  }

  const token = input.sessionToken?.trim() || createSessionToken();
  const row = await queryOne<Record<string, unknown>>(
    `insert into chat_sessions (
       session_token, user_id, customer_name, customer_email, customer_phone, mode, status, last_message_preview
     ) values ($1, $2, $3, $4, $5, 'ai', 'open', $6)
     returning *`,
    [
      token,
      input.userId || null,
      input.customerName?.trim() || "Pengunjung",
      input.customerEmail?.trim() || null,
      input.customerPhone?.trim() || null,
      "Halo! CS AI siap membantu.",
    ],
  );

  if (!row) throw new Error("Gagal membuat sesi chat.");
  const session = mapChatSession(row);

  // Welcome message from CS AI
  await appendChatMessage({
    sessionId: session.id,
    senderRole: "ai",
    senderName: "Crestt CS AI",
    content:
      "Halo! Saya **Crestt CS AI** 🤖. Ada yang bisa saya bantu soal produk digital, pembayaran (QRIS / GoPay / ShopeePay / DANA / OVO / Bank), bukti transfer, atau klaim akun? Klik **Hubungkan ke Admin** kapan saja jika ingin live chat langsung dengan admin.",
  });

  const refreshed = (await getChatSessionById(session.id)) ?? session;
  return { session: refreshed, created: true };
}

export async function listChatSessionsForAdmin(limit = 80): Promise<ChatSession[]> {
  const rows = await query<Record<string, unknown>>(
    `select * from chat_sessions
     order by
       case status
         when 'waiting_admin' then 0
         when 'active_admin' then 1
         when 'open' then 2
         else 3
       end,
       last_message_at desc
     limit $1`,
    [limit],
  );
  return rows.map(mapChatSession);
}

export async function getChatMessages(sessionId: string, afterIso?: string | null): Promise<ChatMessage[]> {
  if (!isUuid(sessionId)) return [];
  const rows = afterIso
    ? await query<Record<string, unknown>>(
        `select * from chat_messages
         where session_id = $1 and created_at > $2::timestamptz
         order by created_at asc
         limit 100`,
        [sessionId, afterIso],
      )
    : await query<Record<string, unknown>>(
        `select * from chat_messages
         where session_id = $1
         order by created_at asc
         limit 150`,
        [sessionId],
      );
  return rows.map(mapChatMessage);
}

export async function appendChatMessage(input: {
  sessionId: string;
  senderRole: ChatSenderRole;
  senderName?: string | null;
  content: string;
}): Promise<{ message: ChatMessage; session: ChatSession }> {
  const cleanContent = input.content.trim();
  if (!cleanContent) throw new Error("Pesan tidak boleh kosong.");

  const msgRow = await queryOne<Record<string, unknown>>(
    `insert into chat_messages (session_id, sender_role, sender_name, content)
     values ($1, $2, $3, $4)
     returning *`,
    [input.sessionId, input.senderRole, input.senderName || null, cleanContent],
  );
  if (!msgRow) throw new Error("Gagal menyimpan pesan.");

  const preview = cleanContent.replace(/\s+/g, " ").slice(0, 140);
  const incAdmin = input.senderRole === "customer" ? 1 : 0;
  const incCustomer = input.senderRole === "admin" || input.senderRole === "ai" ? 1 : 0;

  const sessionRow = await queryOne<Record<string, unknown>>(
    `update chat_sessions
     set last_message_preview = $1,
         last_message_at = now(),
         unread_admin_count = case when $2 = 'admin' then 0 else unread_admin_count + $3 end,
         unread_customer_count = case when $2 = 'customer' then 0 else unread_customer_count + $4 end,
         status = case
           when $2 = 'admin' then 'active_admin'
           when status = 'closed' and $2 = 'customer' then case when mode = 'human' then 'waiting_admin' else 'open' end
           else status
         end
     where id = $5
     returning *`,
    [preview, input.senderRole, incAdmin, incCustomer, input.sessionId],
  );
  if (!sessionRow) throw new Error("Sesi chat tidak ditemukan.");

  const message = mapChatMessage(msgRow);
  const session = mapChatSession(sessionRow);

  emitChatEvent({
    type: "message",
    sessionId: session.id,
    sessionToken: session.session_token,
    message,
    session,
  });

  return { message, session };
}

export async function updateChatSessionState(input: {
  sessionId: string;
  mode?: ChatSessionMode;
  status?: ChatSessionStatus;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  systemNotice?: string;
}): Promise<ChatSession> {
  const row = await queryOne<Record<string, unknown>>(
    `update chat_sessions
     set mode = coalesce($1, mode),
         status = coalesce($2, status),
         customer_name = coalesce($3, customer_name),
         customer_phone = coalesce($4, customer_phone),
         customer_email = coalesce($5, customer_email)
     where id = $6
     returning *`,
    [
      input.mode ?? null,
      input.status ?? null,
      input.customerName?.trim() || null,
      input.customerPhone?.trim() || null,
      input.customerEmail?.trim() || null,
      input.sessionId,
    ],
  );
  if (!row) throw new Error("Sesi chat tidak ditemukan.");

  let session = mapChatSession(row);

  if (input.systemNotice) {
    const res = await appendChatMessage({
      sessionId: session.id,
      senderRole: "system",
      senderName: "Sistem",
      content: input.systemNotice,
    });
    session = res.session;
  } else {
    emitChatEvent({
      type: "session_update",
      sessionId: session.id,
      sessionToken: session.session_token,
      session,
    });
  }

  return session;
}

export async function markChatReadByAdmin(sessionId: string): Promise<ChatSession | null> {
  if (!isUuid(sessionId)) return null;
  const row = await queryOne<Record<string, unknown>>(
    `update chat_sessions set unread_admin_count = 0 where id = $1 returning *`,
    [sessionId],
  );
  if (!row) return null;
  const session = mapChatSession(row);
  emitChatEvent({
    type: "session_update",
    sessionId: session.id,
    sessionToken: session.session_token,
    session,
  });
  return session;
}

export async function markChatReadByCustomer(sessionId: string): Promise<void> {
  if (!isUuid(sessionId)) return;
  await query(`update chat_sessions set unread_customer_count = 0 where id = $1`, [sessionId]);
}
