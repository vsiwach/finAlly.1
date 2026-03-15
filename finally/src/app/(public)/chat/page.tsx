import { ChatPage } from "@/features/chat/components/chat-page";

interface ChatPageRouteProps {
  searchParams: Promise<{ q?: string; checkupId?: string }>;
}

export default async function ChatRoute({ searchParams }: ChatPageRouteProps) {
  const params = await searchParams;

  return (
    <ChatPage
      initialQuestion={params.q ?? null}
      checkupResults={null}
    />
  );
}
