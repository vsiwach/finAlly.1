import { describe, it, expect } from "vitest";
import {
  PORTAL_STEPS,
  buildPortalStepData,
} from "@/features/complaints/lib/portal-steps";

describe("portal-steps", () => {
  describe("PORTAL_STEPS", () => {
    it("defines exactly 5 steps", () => {
      expect(PORTAL_STEPS).toHaveLength(5);
    });

    it("each step has title, description, and tips", () => {
      for (const step of PORTAL_STEPS) {
        expect(step).toHaveProperty("title");
        expect(step).toHaveProperty("description");
        expect(step).toHaveProperty("tips");
        expect(step.title).toBeTruthy();
        expect(step.description).toBeTruthy();
      }
    });

    it("steps cover Select product, Describe issue, Publication, Company, Personal", () => {
      const titles = PORTAL_STEPS.map((s) => s.title.toLowerCase());
      expect(titles.some((t) => t.includes("product"))).toBe(true);
      expect(titles.some((t) => t.includes("issue") || t.includes("describe"))).toBe(true);
      expect(titles.some((t) => t.includes("publication") || t.includes("consent"))).toBe(true);
      expect(titles.some((t) => t.includes("company"))).toBe(true);
      expect(titles.some((t) => t.includes("personal"))).toBe(true);
    });
  });

  describe("buildPortalStepData", () => {
    const mockComplaint = {
      id: "c-1",
      companyName: "Big Bank",
      product: "Checking or savings account",
      subProduct: "Checking account",
      issueCategory: "Overdraft fees",
      narrative: "My bank charged me an excessive overdraft fee.",
      evidence: [
        { transactionId: "tx-1", amount: 35, date: "2026-01-15", name: "Overdraft Fee" },
      ],
      regulation: "EFTA",
      estimatedImpact: 35,
      suggestedResolution: "Refund the fee",
    };

    it("fills product from complaint record", () => {
      const data = buildPortalStepData(mockComplaint);
      const productStep = data.find((d) => d.step === 1);
      expect(productStep?.values).toBeDefined();
      const values = productStep?.values ?? {};
      expect(Object.values(values).some((v) => typeof v === "string" && v.includes("Checking"))).toBe(true);
    });

    it("fills company name", () => {
      const data = buildPortalStepData(mockComplaint);
      const companyStep = data.find((d) => d.step === 4);
      expect(companyStep?.values).toBeDefined();
      const values = companyStep?.values ?? {};
      expect(Object.values(values).some((v) => v === "Big Bank")).toBe(true);
    });

    it("returns data for all 5 steps", () => {
      const data = buildPortalStepData(mockComplaint);
      expect(data).toHaveLength(5);
    });
  });
});
