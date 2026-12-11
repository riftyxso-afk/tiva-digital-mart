import { getChatMessages, getChatSessionByToken } from "@/lib/chat";
import { getChatBus, type ChatBusEvent } from "@/lib/chat-bus";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token")?.trim();
  if (!token) {
    return new Response("Missing token", { status: 400 });
  }

  const initialSession = await getChatSessionByToken(token);
  if (!initialSession) {
    return new Response("Session not found", { status: 404 });
  }

  const encoder = new TextEncoder();
  const seenIds = new Set<string>();
  let lastSeenIso = new Date(Date.now() - 5000).toISOString();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const send = (eventName: string, payload: unknown) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`));
        } catch {
          closed = true;
        }
      };

      const initialMessages = await getChatMessages(initialSession.id);
      for (const m of initialMessages) {
        seenIds.add(m.id);
        lastSeenIso = m.created_at;
      }
      send("init", { session: initialSession, messages: initialMessages });

      const bus = getChatBus();
      const onBusEvent = (event: ChatBusEvent) => {
        if (event.sessionId !== initialSession.id) return;
        if (event.type === "message") {
          if (seenIds.has(event.message.id)) return;
          seenIds.add(event.message.id);
          lastSeenIso = event.message.created_at;
          send("message", { message: event.message, session: event.session });
        } else if (event.type === "session_update") {
          send("session", { session: event.session });
        }
      };
      bus.on("chat:event", onBusEvent);

      const pollTimer = setInterval(async () => {
        if (closed) return;
        try {
          const [freshSession, freshMessages] = await Promise.all([
            getChatSessionByToken(token),
            getChatMessages(initialSession.id, lastSeenIso),
          ]);
          for (const msg of freshMessages) {
            if (!seenIds.has(msg.id)) {
              seenIds.add(msg.id);
              lastSeenIso = msg.created_at;
              send("message", { message: msg, session: freshSession ?? initialSession });
            }
          }
          if (freshSession) {
            send("session", { session: freshSession });
          }
        } catch {
          // Ignore transient poll errors; stream stays alive.
        }
      }, 2500);

      const heartbeatTimer = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          closed = true;
        }
      }, 15_000);

      request.signal.addEventListener("abort", () => {
        closed = true;
        bus.off("chat:event", onBusEvent);
        clearInterval(pollTimer);
        clearInterval(heartbeatTimer);
        try {
          controller.close();
        } catch {}
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
