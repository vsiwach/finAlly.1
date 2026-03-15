import { eq } from "drizzle-orm";
import { ChatPage } from "@/features/chat/components/chat-page";
import { db } from "@/shared/db";
import { checkupResults } from "@/shared/db/schema/checkup";
import { QUESTIONS } from "@/features/checkup/lib/questions";

interface ChatPageRouteProps {
  searchParams: Promise<{ q?: string; checkupId?: string }>;
}

export default async function ChatRoute({ searchParams }: ChatPageRouteProps) {
  const params = await searchParams;

  let checkupData: { score: number; weakAreas: string[] } | null = null;

  if (params.checkupId) {
    const result = await db
      .select({ irtScore: checkupResults.irtScore, responses: checkupResults.responses })
      .from(checkupResults)
      .where(eq(checkupResults.id, params.checkupId))
      .limit(1);

    if (result[0]) {
      const responses = result[0].responses as Record<string, number>;
      const weakAreas = QUESTIONS.filter((q) => {
        const val = responses[q.id] ?? 0;
        return q.reverse ? val >= 3 : val <= 1;
      }).map((q) => q.text);

      checkupData = { score: result[0].irtScore, weakAreas };
    }
  }

  return (
    <ChatPage
      initialQuestion={params.q ?? null}
      checkupResults={checkupData}
    />
  );
}
