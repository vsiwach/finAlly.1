import {
  streamText,
  convertToModelMessages,
  UIMessage,
  tool,
  stepCountIs,
} from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { z } from "zod";
import {
  searchCfpbKnowledge,
  lookupComplaints,
} from "@/features/chat/lib/tools";
import { getSystemPrompt } from "@/features/chat/lib/system-prompt";
import {
  getMessageCount,
  incrementMessageCount,
  FREE_MESSAGE_LIMIT,
} from "@/features/chat/lib/message-limit";
import { cookies } from "next/headers";

export const maxDuration = 30;

export async function POST(req: Request) {
  const {
    messages,
    checkupResults,
  }: {
    messages: UIMessage[];
    checkupResults?: { score: number; weakAreas: string[] };
  } = await req.json();

  // Message limit gating for anonymous users
  const cookieStore = await cookies();
  const sessionId = cookieStore.get("chat-session-id")?.value ?? "anonymous";
  const messageCount = getMessageCount(sessionId);

  // TODO: Check for authenticated user and bypass limit
  // For now, use cookie-based session tracking
  if (messageCount >= FREE_MESSAGE_LIMIT) {
    return Response.json(
      {
        error: "message_limit",
        message: "Sign up to continue the conversation and save your results",
      },
      { status: 403 }
    );
  }

  incrementMessageCount(sessionId);

  // Set session cookie if not present
  if (!cookieStore.get("chat-session-id")) {
    cookieStore.set("chat-session-id", crypto.randomUUID(), {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24, // 24 hours
    });
  }

  const result = streamText({
    model: anthropic("claude-sonnet-4-5-20250514"),
    system: getSystemPrompt(checkupResults),
    messages: await convertToModelMessages(messages),
    tools: {
      searchCfpbKnowledge: tool({
        description:
          "Search CFPB Ask CFPB knowledge base for consumer finance information",
        inputSchema: z.object({
          query: z
            .string()
            .describe("The financial question or topic to search for"),
        }),
        execute: async ({ query }) => {
          return await searchCfpbKnowledge(query);
        },
      }),
      lookupComplaints: tool({
        description:
          "Look up consumer complaints against a financial company",
        inputSchema: z.object({
          company: z.string().describe("Company name to look up"),
        }),
        execute: async ({ company }) => {
          return await lookupComplaints(company);
        },
      }),
    },
    stopWhen: stepCountIs(3),
  });

  return result.toUIMessageStreamResponse();
}
