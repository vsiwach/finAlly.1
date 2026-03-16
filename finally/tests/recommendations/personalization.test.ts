import { describe, it, expect, vi, beforeEach } from "vitest";
import { buildUserProfile, filterByRelevance } from "@/features/recommendations/lib/personalization";
import type { ProductScore } from "@/features/recommendations/lib/types";
import type { CompanyReportCard } from "@/features/company-intel/lib/report-card";

// Mock database and external dependencies
vi.mock("@/shared/db", () => ({
  db: {
    query: {
      plaidItems: { findMany: vi.fn() },
    },
    select: vi.fn().mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([]),
        }),
      }),
    }),
  },
}));

vi.mock("@/features/detection/lib/detection-queries", () => ({
  getIssuesForUser: vi.fn().mockResolvedValue([]),
}));

vi.mock("@/features/accounts/lib/plaid-link", () => ({
  getAccountsGroupedByInstitution: vi.fn().mockResolvedValue([]),
}));

function makeProductScore(overrides: Partial<ProductScore> = {}): ProductScore {
  return {
    companyName: "Test Bank",
    productName: "Test Card",
    overallScore: 75,
    complaintScore: 80,
    featureScore: 70,
    reportCard: {
      companyName: "Test Bank",
      totalComplaints: 5000,
      timelyResponseRate: 0.95,
      disputeRate: 0.1,
      responseBreakdown: {
        closedWithExplanation: 3000,
        closedWithMonetaryRelief: 500,
        closedWithNonMonetaryRelief: 300,
        closedWithoutRelief: 700,
        inProgress: 500,
      },
      topProducts: [],
      topIssues: [],
      industryComparison: null,
      dataAsOf: new Date(),
    },
    features: {},
    ...overrides,
  };
}

describe("buildUserProfile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns a valid profile structure with defaults when no data", async () => {
    const profile = await buildUserProfile("user-123");
    expect(profile).toEqual(
      expect.objectContaining({
        hasCheckingAccount: false,
        hasCreditCard: false,
        hasMortgage: false,
        hasStudentLoan: false,
        totalBalance: 0,
        avgMonthlySpend: 0,
        detectedIssueTypes: expect.any(Array),
        connectedInstitutions: expect.any(Array),
      })
    );
  });

  it("detects account types from Plaid data", async () => {
    const { getAccountsGroupedByInstitution } = await import(
      "@/features/accounts/lib/plaid-link"
    );
    vi.mocked(getAccountsGroupedByInstitution).mockResolvedValue([
      {
        itemId: "item-1",
        institutionName: "Chase",
        institutionId: "ins_1",
        status: "active",
        accounts: [
          {
            id: "acc-1",
            plaidItemId: "item-1",
            plaidAccountId: "pa-1",
            name: "Checking",
            officialName: null,
            type: "depository",
            subtype: "checking",
            mask: "1234",
            currentBalance: 5000,
            availableBalance: 4800,
            creditLimit: null,
            isoCurrencyCode: "USD",
            lastUpdatedAt: null,
            createdAt: new Date(),
          },
          {
            id: "acc-2",
            plaidItemId: "item-1",
            plaidAccountId: "pa-2",
            name: "Credit Card",
            officialName: null,
            type: "credit",
            subtype: "credit card",
            mask: "5678",
            currentBalance: 1200,
            availableBalance: null,
            creditLimit: 10000,
            isoCurrencyCode: "USD",
            lastUpdatedAt: null,
            createdAt: new Date(),
          },
        ],
      },
    ]);

    const profile = await buildUserProfile("user-123");
    expect(profile.hasCheckingAccount).toBe(true);
    expect(profile.hasCreditCard).toBe(true);
    expect(profile.totalBalance).toBe(6200);
    expect(profile.connectedInstitutions).toContain("Chase");
  });
});

describe("filterByRelevance", () => {
  it("deprioritizes products from user's current institutions", () => {
    const products = [
      makeProductScore({ companyName: "Chase", overallScore: 80 }),
      makeProductScore({ companyName: "Ally Bank", overallScore: 75 }),
    ];

    const profile = {
      hasCheckingAccount: true,
      hasCreditCard: true,
      hasMortgage: false,
      hasStudentLoan: false,
      totalBalance: 5000,
      avgMonthlySpend: 2000,
      detectedIssueTypes: [],
      connectedInstitutions: ["Chase"],
    };

    const filtered = filterByRelevance(products, profile);
    // Ally Bank should rank higher since user already banks with Chase
    expect(filtered[0].companyName).toBe("Ally Bank");
  });

  it("boosts products when user has detected issues with current provider", () => {
    const products = [
      makeProductScore({ companyName: "Alternative Bank", overallScore: 70 }),
      makeProductScore({ companyName: "Current Bank", overallScore: 75 }),
    ];

    const profile = {
      hasCheckingAccount: true,
      hasCreditCard: false,
      hasMortgage: false,
      hasStudentLoan: false,
      totalBalance: 5000,
      avgMonthlySpend: 2000,
      detectedIssueTypes: ["excessive_fee", "unfair_practice"],
      connectedInstitutions: ["Current Bank"],
    };

    const filtered = filterByRelevance(products, profile);
    // Alternative Bank should be boosted (user has issues + already with Current Bank)
    expect(filtered[0].companyName).toBe("Alternative Bank");
  });
});
