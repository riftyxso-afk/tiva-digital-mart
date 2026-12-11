import { NextResponse } from "next/server";
import {
  appendChatMessage,
  getChatMessages,
  getChatSessionByToken,
  updateChatSessionState,
} from "@/lib/chat";
import { generateCsAiReply } from "@/lib/cs-ai";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type { ChatMessage } from "@/types/store";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`chat-msg:${ip}`, 30, 5 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { ok: false, error: `Pesan terlalu cepat. Coba lagi dalam ${rl.retryAfterSec} detik.` },
        { status: 429 },
      );
    }

    const body = (await request.json()) as {
      sessionToken?: string;
      content?: string;
      customerName?: string;
      customerPhone?: string;
      action?: "send" | "handoff_admin" | "resume_ai";
    };

    if (body.content && body.content.length > 1200) {
      body.content = body.content.slice(0, 1200);
    }

    if (!body.sessionToken) {
      return NextResponse.json({ ok: false, error: "Session token wajib diisi." }, { status: 400 });
    }

    let session = await getChatSessionByToken(body.sessionToken);
    if (!session) {
      return NextResponse.json({ ok: false, error: "Sesi chat tidak ditemukan." }, { status: 404 });
    }

    if (body.customerName || body.customerPhone) {
      session = await updateChatSessionState({
        sessionId: session.id,
        customerName: body.customerName,
        customerPhone: body.customerPhone,
      });
    }

    if (body.action === "handoff_admin") {
      session = await updateChatSessionState({
        sessionId: session.id,
        mode: "human",
        status: "waiting_admin",
        systemNotice:
          "Permintaan Live Chat ke Admin diterima. Admin sedang dihubungi — balas langsung di sini, pesanmu terkirim secara realtime.",
      });
      const messages = await getChatMessages(session.id);
      return NextResponse.json({ ok: true, session, messages });
    }

    if (body.action === "resume_ai") {
      session = await updateChatSessionState({
        sessionId: session.id,
        mode: "ai",
        status: "open",
        systemNotice: "Kembali ke mode CS AI otomatis 24/7.",
      });
      const messages = await getChatMessages(session.id);
      return NextResponse.json({ ok: true, session, messages });
    }

    const content = (body.content ?? "").trim();
    if (!content) {
      return NextResponse.json({ ok: false, error: "Pesan tidak boleh kosong." }, { status: 400 });
    }

    const customerRes = await appendChatMessage({
      sessionId: session.id,
      senderRole: "customer",
      senderName: session.customer_name,
      content,
    });
    session = customerRes.session;
    const newMessages: ChatMessage[] = [customerRes.message];

    if (session.mode === "ai") {
      const history = await getChatMessages(session.id);
      const aiResult = await generateCsAiReply({ userMessage: content, history });
      const aiRes = await appendChatMessage({
        sessionId: session.id,
        senderRole: "ai",
        senderName: "Crestt CS AI",
        content: aiResult.reply,
      });
      session = aiRes.session;
      newMessages.push(aiRes.message);

      if (aiResult.escalateToAdmin) {
        session = await updateChatSessionState({
          sessionId: session.id,
          mode: "human",
          status: "waiting_admin",
        });
      }
    }

    return NextResponse.json({ ok: true, session, newMessages });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Gagal mengirim pesan." },
      { status: 500 },
    );
  }
}
