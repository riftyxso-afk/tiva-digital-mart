import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { appendChatMessage, getChatSessionById, updateChatSessionState } from "@/lib/chat";

export async function POST(request: Request) {
  let admin: { userId: string; email: string; fullName: string };
  try {
    admin = await requireAdmin();
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Unauthorized" },
      { status: 401 },
    );
  }

  try {
    const body = (await request.json()) as { sessionId?: string; content?: string };
    if (!body.sessionId || !body.content?.trim()) {
      return NextResponse.json({ ok: false, error: "sessionId dan pesan wajib diisi." }, { status: 400 });
    }

    const existing = await getChatSessionById(body.sessionId);
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Sesi chat tidak ditemukan." }, { status: 404 });
    }

    if (existing.mode !== "human") {
      await updateChatSessionState({
        sessionId: existing.id,
        mode: "human",
        status: "active_admin",
      });
    }

    const result = await appendChatMessage({
      sessionId: existing.id,
      senderRole: "admin",
      senderName: admin.fullName || "Admin Crestt",
      content: body.content.trim(),
    });

    return NextResponse.json({ ok: true, message: result.message, session: result.session });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Gagal mengirim balasan admin." },
      { status: 500 },
    );
  }
}
