import { describe, it, expect } from "vitest";
import {
  getEscalationPrompt,
  buildEscalationRequest,
} from "@/features/complaints/lib/escalation-analyzer";
import type { StatusHistoryEntry } from "@/features/complaints/lib/types";

describe("escalation-analyzer", () => {
  describe("getEscalationPrompt", () => {
    it("returns system prompt mentioning CFPB escalation options", () => {
      const prompt = getEscalationPrompt();
      expect(prompt).toContain("CFPB");
      expect(prompt).toContain("reopen");
    });

    it("includes state attorney general as an option", () => {
      const prompt = getEscalationPrompt();
      expect(prompt.toLowerCase()).toContain("state");
      expect(prompt.toLowerCase()).toContain("attorney general");
    });

    it("includes BBB as an option", () => {
      const prompt = getEscalationPrompt();
      expect(prompt).toContain("BBB");
    });

    it("includes small claims court as an option", () => {
      const prompt = getEscalationPrompt();
      expect(prompt.toLowerCase()).toContain("small claims");
    });

    it("includes social media escalation", () => {
      const prompt = getEscalationPrompt();
      expect(prompt.toLowerCase()).toContain("social media");
    });

    it("uses advocacy framing", () => {
      const prompt = getEscalationPrompt();
      expect(prompt).toContain("potential concern");
    });
  });

  describe("buildEscalationRequest", () => {
    const mockComplaint = {
      companyName: "Big Bank",
      product: "Checking or savings account",
      status: "submitted" as const,
      statusHistory: [
        { status: "drafting", date: "2026-01-01T00:00:00Z" },
        { status: "submitted", date: "2026-01-10T00:00:00Z" },
      ] as StatusHistoryEntry[],
      evidence: [
        { transactionId: "tx-1", amount: 35, date: "2026-01-05", name: "Fee" },
      ],
      regulation: "EFTA",
      estimatedImpact: 600,
      submittedAt: "2026-01-10T00:00:00Z",
      issueCategory: "Overdraft fees",
    };

    const mockReportCard = {
      companyName: "Big Bank",
      totalComplaints: 50000,
      timelyResponseRate: 0.85,
      disputeRate: 0.12,
      responseBreakdown: {
        closedWithExplanation: 30000,
        closedWithMonetaryRelief: 5000,
        closedWithNonMonetaryRelief: 3000,
        closedWithoutRelief: 2000,
        inProgress: 10000,
      },
      topProducts: [{ name: "Checking or savings account", count: 20000 }],
      topIssues: [{ name: "Overdraft fees", count: 8000 }],
      industryComparison: null,
      dataAsOf: new Date("2026-01-15"),
    };

    it("includes complaint age calculation", () => {
      const request = buildEscalationRequest(mockComplaint, mockReportCard);
      expect(request).toContain("days");
    });

    it("includes company name", () => {
      const request = buildEscalationRequest(mockComplaint, mockReportCard);
      expect(request).toContain("Big Bank");
    });

    it("includes estimated impact", () => {
      const request = buildEscalationRequest(mockComplaint, mockReportCard);
      expect(request).toContain("600");
    });

    it("includes company timely response rate from report card", () => {
      const request = buildEscalationRequest(mockComplaint, mockReportCard);
      expect(request).toContain("85");
    });

    it("includes dispute rate from report card", () => {
      const request = buildEscalationRequest(mockComplaint, mockReportCard);
      expect(request).toContain("12");
    });

    it("includes regulation when present", () => {
      const request = buildEscalationRequest(mockComplaint, mockReportCard);
      expect(request).toContain("EFTA");
    });

    it("includes complaint status", () => {
      const request = buildEscalationRequest(mockComplaint, mockReportCard);
      expect(request).toContain("submitted");
    });

    it("includes issue category when present", () => {
      const request = buildEscalationRequest(mockComplaint, mockReportCard);
      expect(request).toContain("Overdraft fees");
    });
  });
});
