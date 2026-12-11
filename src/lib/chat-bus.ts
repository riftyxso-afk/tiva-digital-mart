import { EventEmitter } from "node:events";
import type { ChatMessage, ChatSession } from "@/types/store";

export type ChatBusEvent =
  | {
      type: "message";
      sessionId: string;
      sessionToken: string;
      message: ChatMessage;
      session: ChatSession;
    }
  | {
      type: "session_update";
      sessionId: string;
      sessionToken: string;
      session: ChatSession;
    };

const globalForBus = globalThis as unknown as {
  __tivaChatBus?: EventEmitter;
};

export function getChatBus(): EventEmitter {
  if (!globalForBus.__tivaChatBus) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(200);
    globalForBus.__tivaChatBus = emitter;
  }
  return globalForBus.__tivaChatBus;
}

export function emitChatEvent(event: ChatBusEvent) {
  getChatBus().emit("chat:event", event);
}
