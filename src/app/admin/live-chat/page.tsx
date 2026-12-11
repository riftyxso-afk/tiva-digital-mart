import { LiveChatWorkspace } from "@/components/admin/live-chat-workspace";
import { requireAdmin } from "@/lib/auth";
import { getChatMessages, listChatSessionsForAdmin } from "@/lib/chat";

export default async function AdminLiveChatPage() {
  await requireAdmin();
  const sessions = await listChatSessionsForAdmin(80);
  const initialMessages = sessions[0] ? await getChatMessages(sessions[0].id) : [];

  return <LiveChatWorkspace initialSessions={sessions} initialMessages={initialMessages} />;
}
