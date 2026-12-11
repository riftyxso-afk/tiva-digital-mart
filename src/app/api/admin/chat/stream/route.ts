import { requireAdmin } from "@/lib/auth";
import { listChatSessionsForAdmin } from "@/lib/chat";
import { getChatBus, type ChatBusEvent } from "@/lib/chat-bus";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    await requireAdmin();
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();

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

      const initialSessions = await listChatSessionsForAdmin(80);
      send("sessions", { sessions: initialSessions });

      const bus = getChatBus();
      const onBusEvent = (event: ChatBusEvent) => {
        if (event.type === "message") {
          send("message", {
            sessionId: event.sessionId,
            message: event.message,
            session: event.session,
          });
        } else if (event.type === "session_update") {
          send("session_update", {
            sessionId: event.sessionId,
            session: event.session,
          });
        }
      };
      bus.on("chat:event", onBusEvent);

      const pollTimer = setInterval(async () => {
        if (closed) return;
        try {
          const sessions = await listChatSessionsForAdmin(80);
          send("sessions", { sessions });
        } catch {}
      }, 4000);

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
