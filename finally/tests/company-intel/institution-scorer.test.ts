import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock dependencies
vi.mock("@/shared/db", () => ({
  db: {
    selectDistinct: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
  },
}));

vi.mock("@/features/company-intel/lib/institution-map", () => ({
  resolveCfpbName: vi.fn(),
}));

vi.mock("@/features/company-intel/lib/report-card", () => ({
  getCompanyReportCard: vi.fn(),
}));

import { scoreConnectedInstitutions } from "@/features/company-intel/lib/institution-scorer";
import { resolveCfpbName } from "@/features/company-intel/lib/institution-map";
import { getCompanyReportCard } from "@/features/company-intel/lib/report-card";
import { db } from "@/shared/db";

const mockReportCard = {
  companyName: "JPMORGAN CHASE & CO.",
  totalComplaints: 50000,
  timelyResponseRate: 0.94,
  disputeRate: 0.09,
  responseBreakdown: {
    closedWithExplanation: 30000,
    closedWithMonetaryRelief: 10000,
    closedWithNonMonetaryRelief: 5000,
    closedWithoutRelief: 3000,
    inProgress: 2000,
  },
  topProducts: [{ name: "Credit card", count: 20000 }],
  topIssues: [{ name: "Billing", count: 15000 }],
  industryComparison: null,
  dataAsOf: new Date(),
};

describe("scoreConnectedInstitutions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("scores connected institutions with resolved CFPB names", async () => {
    // Mock plaidItems query returning 2 institutions
    (db.selectDistinct as ReturnType<typeof vi.fn>).mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([
          { institutionName: "Chase" },
          { institutionName: "Local Credit Union" },
        ]),
      }),
    });

    // Chase resolves, Local Credit Union does not
    (resolveCfpbName as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce("JPMORGAN CHASE & CO.")
      .mockResolvedValueOnce(null);

    (getCompanyReportCard as ReturnType<typeof vi.fn>).mockResolvedValue(mockReportCard);

    const scores = await scoreConnectedInstitutions("user-123");

    expect(scores).toHaveLength(2);

    // Chase: resolved and scored
    expect(scores[0].institutionName).toBe("Chase");
    expect(scores[0].cfpbName).toBe("JPMORGAN CHASE & CO.");
    expect(scores[0].reportCard).toBeTruthy();
    expect(scores[0].reportCard?.totalComplaints).toBe(50000);

    // Local Credit Union: unresolved
    expect(scores[1].institutionName).toBe("Local Credit Union");
    expect(scores[1].cfpbName).toBeNull();
    expect(scores[1].reportCard).toBeNull();
  });

  it("handles partial failures gracefully via Promise.allSettled", async () => {
    (db.selectDistinct as ReturnType<typeof vi.fn>).mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([
          { institutionName: "Chase" },
          { institutionName: "Wells Fargo" },
        ]),
      }),
    });

    (resolveCfpbName as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce("JPMORGAN CHASE & CO.")
      .mockResolvedValueOnce("WELLS FARGO & COMPANY");

    // Chase succeeds, Wells Fargo fails
    (getCompanyReportCard as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce(mockReportCard)
      .mockRejectedValueOnce(new Error("CFPB API timeout"));

    const scores = await scoreConnectedInstitutions("user-123");

    expect(scores).toHaveLength(2);
    // Chase succeeded
    expect(scores[0].reportCard).toBeTruthy();
    // Wells Fargo failed gracefully
    expect(scores[1].institutionName).toBe("Wells Fargo");
    expect(scores[1].cfpbName).toBe("WELLS FARGO & COMPANY");
    expect(scores[1].reportCard).toBeNull();
  });

  it("returns empty array when user has no connected institutions", async () => {
    (db.selectDistinct as ReturnType<typeof vi.fn>).mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    });

    const scores = await scoreConnectedInstitutions("user-no-accounts");

    expect(scores).toEqual([]);
  });
});
