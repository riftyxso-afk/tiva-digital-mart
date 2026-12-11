import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  getChatMessages,
  listChatSessionsForAdmin,
  markChatReadByAdmin,
  updateChatSessionState,
} from "@/lib/chat";
import type { ChatSessionMode, ChatSessionStatus } from "@/types/store";

export async function GET(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Unauthorized" },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("sessionId");
  const sessions = await listChatSessionsForAdmin(100);
  const activeId = sessionId || sessions[0]?.id || null;
  const messages = activeId ? await getChatMessages(activeId) : [];
  if (activeId && sessionId) {
    await markChatReadByAdmin(activeId);
  }

  return NextResponse.json({ ok: true, sessions, messages });
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Unauthorized" },
      { status: 401 },
    );
  }

  const body = (await request.json()) as {
    sessionId?: string;
    mode?: ChatSessionMode;
    status?: ChatSessionStatus;
    markRead?: boolean;
  };

  if (!body.sessionId) {
    return NextResponse.json({ ok: false, error: "sessionId wajib diisi." }, { status: 400 });
  }

  if (body.markRead) {
    const session = await markChatReadByAdmin(body.sessionId);
    return NextResponse.json({ ok: true, session });
  }

  let systemNotice: string | undefined;
  if (body.mode === "human") {
    systemNotice = "Admin telah mengambil alih percakapan (Live Chat aktif).";
  } else if (body.mode === "ai") {
    systemNotice = "Admin mengembalikan percakapan ke Crestt CS AI.";
  } else if (body.status === "closed") {
    systemNotice = "Sesi chat ditandai selesai oleh admin. Kirim pesan baru kapan saja untuk membuka ulang.";
  }

  const session = await updateChatSessionState({
    sessionId: body.sessionId,
    mode: body.mode,
    status: body.status,
    systemNotice,
  });

  return NextResponse.json({ ok: true, session });
}
