import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the CFPB client
vi.mock("@/shared/lib/cfpb-client", () => ({
  getCompanyAggregations: vi.fn(),
  suggestCompany: vi.fn(),
}));

// Mock the DB
vi.mock("@/shared/db", () => ({
  db: {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    onConflictDoUpdate: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
    execute: vi.fn(),
  },
}));

import { getCompanyReportCard, type CompanyReportCard } from "@/features/company-intel/lib/report-card";
import { getCompanyAggregations } from "@/shared/lib/cfpb-client";
import { db } from "@/shared/db";

const mockAggregationsResponse = {
  hits: {
    hits: [],
    total: 15432,
  },
  aggregations: {
    product: {
      buckets: [
        { key: "Credit card", doc_count: 5000 },
        { key: "Mortgage", doc_count: 4000 },
        { key: "Checking or savings account", doc_count: 3000 },
        { key: "Credit reporting", doc_count: 2000 },
        { key: "Student loan", doc_count: 1000 },
        { key: "Vehicle loan", doc_count: 432 },
      ],
    },
    issue: {
      buckets: [
        { key: "Problem with a purchase shown on your statement", doc_count: 3000 },
        { key: "Incorrect information on your report", doc_count: 2500 },
        { key: "Managing an account", doc_count: 2000 },
        { key: "Closing an account", doc_count: 1500 },
        { key: "Fees or interest", doc_count: 1000 },
        { key: "Getting a credit card", doc_count: 500 },
      ],
    },
    company_response: {
      buckets: [
        { key: "Closed with explanation", doc_count: 8000 },
        { key: "Closed with monetary relief", doc_count: 3000 },
        { key: "Closed with non-monetary relief", doc_count: 2000 },
        { key: "Closed without relief", doc_count: 1432 },
        { key: "In progress", doc_count: 1000 },
      ],
    },
    timely: {
      buckets: [
        { key: "Yes", doc_count: 14500 },
        { key: "No", doc_count: 932 },
      ],
    },
  },
};

describe("getCompanyReportCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches from CFPB API on cache miss and returns typed report card", async () => {
    // Simulate cache miss (empty result)
    (db.select as ReturnType<typeof vi.fn>).mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    });
    (db.insert as ReturnType<typeof vi.fn>).mockReturnValue({
      values: vi.fn().mockReturnValue({
        onConflictDoUpdate: vi.fn().mockReturnValue({
          set: vi.fn().mockResolvedValue(undefined),
        }),
      }),
    });
    (getCompanyAggregations as ReturnType<typeof vi.fn>).mockResolvedValue(mockAggregationsResponse);

    const card = await getCompanyReportCard("BANK OF AMERICA, NATIONAL ASSOCIATION");

    expect(getCompanyAggregations).toHaveBeenCalledWith("BANK OF AMERICA, NATIONAL ASSOCIATION");
    expect(card.companyName).toBe("BANK OF AMERICA, NATIONAL ASSOCIATION");
    expect(card.totalComplaints).toBe(15432);
    expect(card.timelyResponseRate).toBeCloseTo(14500 / 15432, 4);
    expect(card.topProducts).toHaveLength(5);
    expect(card.topProducts[0]).toEqual({ name: "Credit card", count: 5000 });
    expect(card.topIssues).toHaveLength(5);
    expect(card.responseBreakdown).toEqual({
      closedWithExplanation: 8000,
      closedWithMonetaryRelief: 3000,
      closedWithNonMonetaryRelief: 2000,
      closedWithoutRelief: 1432,
      inProgress: 1000,
    });
    expect(card.dataAsOf).toBeInstanceOf(Date);
  });

  it("returns cached data when companyStats is fresh", async () => {
    const cachedRow = {
      id: "test-id",
      companyName: "CHASE BANK",
      totalComplaints: 5000,
      timelyResponseRate: 0.95,
      disputeRate: 0.1,
      topProducts: [{ name: "Credit card", count: 2000 }],
      topIssues: [{ name: "Billing", count: 1000 }],
      responseBreakdown: { closedWithExplanation: 3000 },
      lastUpdated: new Date(), // fresh
    };

    (db.select as ReturnType<typeof vi.fn>).mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([cachedRow]),
      }),
    });

    const card = await getCompanyReportCard("CHASE BANK");

    expect(getCompanyAggregations).not.toHaveBeenCalled();
    expect(card.companyName).toBe("CHASE BANK");
    expect(card.totalComplaints).toBe(5000);
  });

  it("handles zero complaints gracefully", async () => {
    (db.select as ReturnType<typeof vi.fn>).mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([]),
      }),
    });
    (getCompanyAggregations as ReturnType<typeof vi.fn>).mockResolvedValue({
      hits: { hits: [], total: 0 },
      aggregations: {
        product: { buckets: [] },
        issue: { buckets: [] },
        company_response: { buckets: [] },
        timely: { buckets: [] },
      },
    });
    (db.insert as ReturnType<typeof vi.fn>).mockReturnValue({
      values: vi.fn().mockReturnValue({
        onConflictDoUpdate: vi.fn().mockReturnValue({
          set: vi.fn().mockResolvedValue(undefined),
        }),
      }),
    });

    const card = await getCompanyReportCard("NO COMPLAINTS INC");

    expect(card.totalComplaints).toBe(0);
    expect(card.timelyResponseRate).toBe(0);
    expect(card.topProducts).toEqual([]);
    expect(card.topIssues).toEqual([]);
  });
});
