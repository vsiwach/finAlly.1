import {
  streamText,
  convertToModelMessages,
  UIMessage,
  tool,
  stepCountIs,
} from "ai";
import { anthropic } from "@ai-sdk/anthropic";
import { z } from "zod";
import { auth } from "@/features/auth/lib/auth";
import { getComplaint } from "@/features/complaints/lib/complaint-queries";
import {
  getComplaintDraftingPrompt,
  buildDraftRequest,
} from "@/features/complaints/lib/complaint-drafter";
import {
  searchCfpbKnowledge,
  lookupComplaints,
} from "@/features/chat/lib/tools";

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { complaintId } = await req.json();
    if (!complaintId) {
      return Response.json(
        { error: "complaintId is required" },
        { status: 400 }
      );
    }

    const complaint = await getComplaint(complaintId, session.user.id);
    if (!complaint) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    const userMessage = buildDraftRequest({
      companyName: complaint.companyName,
      product: complaint.product,
      subProduct: complaint.subProduct,
      issueCategory: complaint.issueCategory,
      evidence: complaint.evidence,
      regulation: complaint.regulation,
      estimatedImpact: complaint.estimatedImpact,
      suggestedResolution: complaint.suggestedResolution,
    });

    const messages: UIMessage[] = [
      {
        id: "draft-request",
        role: "user",
        parts: [{ type: "text", text: userMessage }],
      },
    ];

    const result = streamText({
      model: anthropic("claude-sonnet-4-5-20250514"),
      system: getComplaintDraftingPrompt(),
      messages: await convertToModelMessages(messages),
      tools: {
        searchCfpbKnowledge: tool({
          description:
            "Search CFPB knowledge base for consumer finance regulations and guidance",
          inputSchema: z.object({
            query: z
              .string()
              .describe("The regulation or consumer protection topic to search"),
          }),
          execute: async ({ query }) => {
            return await searchCfpbKnowledge(query);
          },
        }),
        lookupComplaints: tool({
          description:
            "Look up complaint statistics for a financial company",
          inputSchema: z.object({
            company: z
              .string()
              .describe("Company name to look up complaint data for"),
          }),
          execute: async ({ company }) => {
            return await lookupComplaints(company);
          },
        }),
      },
      stopWhen: stepCountIs(3),
    });

    return result.toUIMessageStreamResponse();
  } catch (error) {
    console.error("Failed to draft complaint:", error);
    return Response.json(
      { error: "Failed to draft complaint" },
      { status: 500 }
    );
  }
}
