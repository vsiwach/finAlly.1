import { describe, it, expect } from "vitest";
import {
  getComplaintDraftingPrompt,
  buildDraftRequest,
} from "@/features/complaints/lib/complaint-drafter";

describe("complaint-drafter", () => {
  describe("getComplaintDraftingPrompt", () => {
    it("returns system prompt with advocacy framing rules", () => {
      const prompt = getComplaintDraftingPrompt();
      expect(prompt).toContain("potential concern");
      expect(prompt).toContain("Introduction");
      expect(prompt).toContain("Evidence");
      expect(prompt).toContain("Resolution");
    });

    it("includes banned phrase guidance", () => {
      const prompt = getComplaintDraftingPrompt();
      // Should mention what NOT to say
      expect(prompt.toLowerCase()).toContain("violation");
    });

    it("includes character limit guidance", () => {
      const prompt = getComplaintDraftingPrompt();
      expect(prompt).toContain("3900");
    });
  });

  describe("buildDraftRequest", () => {
    const mockComplaint = {
      id: "c-1",
      companyName: "Big Bank",
      product: "Checking or savings account",
      subProduct: null,
      issueCategory: null,
      narrative: "",
      evidence: [
        { transactionId: "tx-1", amount: 35, date: "2026-01-15", name: "Overdraft Fee" },
      ],
      regulation: "EFTA",
      estimatedImpact: 35,
      suggestedResolution: null,
      institutionName: "Big Bank",
    };

    it("includes evidence details in the request", () => {
      const request = buildDraftRequest(mockComplaint);
      expect(request).toContain("Overdraft Fee");
      expect(request).toContain("35");
    });

    it("includes company name", () => {
      const request = buildDraftRequest(mockComplaint);
      expect(request).toContain("Big Bank");
    });

    it("includes regulation when present", () => {
      const request = buildDraftRequest(mockComplaint);
      expect(request).toContain("EFTA");
    });

    it("includes product category", () => {
      const request = buildDraftRequest(mockComplaint);
      expect(request).toContain("Checking or savings account");
    });
  });
});
