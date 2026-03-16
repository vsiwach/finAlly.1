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
  getEscalationPrompt,
  buildEscalationRequest,
} from "@/features/complaints/lib/escalation-analyzer";
import { getCompanyReportCard } from "@/features/company-intel/lib/report-card";
import { lookupComplaints } from "@/features/chat/lib/tools";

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

    // Fetch company report card for context
    const reportCard = await getCompanyReportCard(complaint.companyName);

    const userMessage = buildEscalationRequest(
      {
        companyName: complaint.companyName,
        product: complaint.product,
        status: complaint.status as Parameters<typeof buildEscalationRequest>[0]["status"],
        statusHistory: (complaint.statusHistory ?? []) as Parameters<typeof buildEscalationRequest>[0]["statusHistory"],
        evidence: complaint.evidence,
        regulation: complaint.regulation,
        estimatedImpact: complaint.estimatedImpact,
        submittedAt: complaint.submittedAt?.toISOString() ?? null,
        issueCategory: complaint.issueCategory,
      },
      reportCard
    );

    const messages: UIMessage[] = [
      {
        id: "escalation-request",
        role: "user",
        parts: [{ type: "text", text: userMessage }],
      },
    ];

    const result = streamText({
      model: anthropic("claude-sonnet-4-5-20250514"),
      system: getEscalationPrompt(),
      messages: await convertToModelMessages(messages),
      tools: {
        lookupComplaints: tool({
          description:
            "Look up recent complaint data for a financial company from the CFPB database",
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
    console.error("Failed to analyze escalation:", error);
    return Response.json(
      { error: "Failed to analyze escalation options" },
      { status: 500 }
    );
  }
}
