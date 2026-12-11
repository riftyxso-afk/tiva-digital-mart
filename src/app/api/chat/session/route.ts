import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getChatMessages, getOrCreateChatSession, markChatReadByCustomer } from "@/lib/chat";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      sessionToken?: string;
      customerName?: string;
      customerEmail?: string;
      customerPhone?: string;
    };

    const clerkSession = await getCurrentSession().catch(() => null);
    const { session } = await getOrCreateChatSession({
      sessionToken: body.sessionToken,
      userId: clerkSession?.userId ?? null,
      customerName: body.customerName || clerkSession?.fullName || null,
      customerEmail: body.customerEmail || clerkSession?.email || null,
      customerPhone: body.customerPhone || null,
    });

    await markChatReadByCustomer(session.id);
    const messages = await getChatMessages(session.id);

    return NextResponse.json({ ok: true, session, messages });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Gagal memulai sesi chat." },
      { status: 500 },
    );
  }
}
