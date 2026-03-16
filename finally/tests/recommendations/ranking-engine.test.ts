import { describe, it, expect } from "vitest";
import {
  computeComplaintScore,
  rankCreditCards,
  rankBanking,
  rankLoans,
} from "@/features/recommendations/lib/ranking-engine";
import type { CompanyReportCard } from "@/features/company-intel/lib/report-card";
import type { CreditCardProduct, UserFinancialProfile } from "@/features/recommendations/lib/types";

function makeReportCard(overrides: Partial<CompanyReportCard> = {}): CompanyReportCard {
  return {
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
    topProducts: [{ name: "Credit card", count: 2000 }],
    topIssues: [{ name: "Billing disputes", count: 1000 }],
    industryComparison: null,
    dataAsOf: new Date(),
    ...overrides,
  };
}

const defaultProfile: UserFinancialProfile = {
  hasCheckingAccount: true,
  hasCreditCard: true,
  hasMortgage: false,
  hasStudentLoan: false,
  totalBalance: 5000,
  avgMonthlySpend: 2000,
  detectedIssueTypes: [],
  connectedInstitutions: [],
};

describe("computeComplaintScore", () => {
  it("returns a score between 0 and 100", () => {
    const card = makeReportCard();
    const score = computeComplaintScore(card);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  it("gives higher score to company with better timely response rate", () => {
    const goodCard = makeReportCard({ timelyResponseRate: 0.98, disputeRate: 0.05 });
    const badCard = makeReportCard({ timelyResponseRate: 0.60, disputeRate: 0.30 });
    expect(computeComplaintScore(goodCard)).toBeGreaterThan(computeComplaintScore(badCard));
  });

  it("gives higher score to company with lower dispute rate", () => {
    const lowDispute = makeReportCard({ timelyResponseRate: 0.90, disputeRate: 0.05 });
    const highDispute = makeReportCard({ timelyResponseRate: 0.90, disputeRate: 0.50 });
    expect(computeComplaintScore(lowDispute)).toBeGreaterThan(computeComplaintScore(highDispute));
  });

  it("does not unfairly penalize large banks by raw complaint count", () => {
    // A large bank with 100k complaints but great metrics should score well
    const largeBankGood = makeReportCard({
      companyName: "Big Bank",
      totalComplaints: 100000,
      timelyResponseRate: 0.98,
      disputeRate: 0.03,
    });
    // A small bank with 100 complaints but terrible metrics
    const smallBankBad = makeReportCard({
      companyName: "Small Bank",
      totalComplaints: 100,
      timelyResponseRate: 0.50,
      disputeRate: 0.40,
    });
    // Large bank with great metrics should still score higher
    expect(computeComplaintScore(largeBankGood)).toBeGreaterThan(
      computeComplaintScore(smallBankBad)
    );
  });
});

describe("rankCreditCards", () => {
  it("sorts cards by composite score (complaint 40% + feature 60%)", () => {
    const cards: Array<{ card: CreditCardProduct; reportCard: CompanyReportCard }> = [
      {
        card: {
          issuer: "Bad Bank",
          cardName: "High Fee Card",
          agreementUrl: null,
          terms: { purchaseApr: 29.99, annualFee: 95, lateFee: 40 },
        },
        reportCard: makeReportCard({
          companyName: "Bad Bank",
          timelyResponseRate: 0.60,
          disputeRate: 0.30,
        }),
      },
      {
        card: {
          issuer: "Good Bank",
          cardName: "Low Fee Card",
          agreementUrl: null,
          terms: { purchaseApr: 14.99, annualFee: 0, lateFee: 25 },
        },
        reportCard: makeReportCard({
          companyName: "Good Bank",
          timelyResponseRate: 0.98,
          disputeRate: 0.05,
        }),
      },
    ];

    const ranked = rankCreditCards(cards, defaultProfile);
    expect(ranked.length).toBe(2);
    // Good Bank should rank higher (better complaints AND better features)
    expect(ranked[0].companyName).toBe("Good Bank");
    expect(ranked[1].companyName).toBe("Bad Bank");
    // All scores should be 0-100
    for (const product of ranked) {
      expect(product.overallScore).toBeGreaterThanOrEqual(0);
      expect(product.overallScore).toBeLessThanOrEqual(100);
      expect(product.featureScore).not.toBeNull();
    }
  });

  it("handles cards without agreement terms (complaint-only)", () => {
    const cards: Array<{ card: CreditCardProduct; reportCard: CompanyReportCard }> = [
      {
        card: {
          issuer: "No Terms Bank",
          cardName: "Mystery Card",
          agreementUrl: null,
          terms: null,
        },
        reportCard: makeReportCard({ companyName: "No Terms Bank" }),
      },
    ];

    const ranked = rankCreditCards(cards, defaultProfile);
    expect(ranked.length).toBe(1);
    expect(ranked[0].featureScore).toBeNull();
    // Overall score should still be based on complaint score
    expect(ranked[0].overallScore).toBeGreaterThan(0);
  });
});

describe("rankBanking", () => {
  it("ranks by complaint score only", () => {
    const companies = [
      makeReportCard({ companyName: "Bad Bank", timelyResponseRate: 0.50, disputeRate: 0.40 }),
      makeReportCard({ companyName: "Good Bank", timelyResponseRate: 0.98, disputeRate: 0.05 }),
    ];
    const ranked = rankBanking(companies, defaultProfile);
    expect(ranked[0].companyName).toBe("Good Bank");
    expect(ranked[0].featureScore).toBeNull();
  });
});

describe("rankLoans", () => {
  it("ranks by complaint score only", () => {
    const companies = [
      makeReportCard({ companyName: "Predatory Lender", timelyResponseRate: 0.40, disputeRate: 0.50 }),
      makeReportCard({ companyName: "Fair Lender", timelyResponseRate: 0.95, disputeRate: 0.08 }),
    ];
    const ranked = rankLoans(companies, defaultProfile);
    expect(ranked[0].companyName).toBe("Fair Lender");
  });
});
