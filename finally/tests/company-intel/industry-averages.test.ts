import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the DB
vi.mock("@/shared/db", () => ({
  db: {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
  },
}));

import {
  computeIndustryAverages,
  computeCompanyComparison,
  _resetCache,
  type IndustryAverages,
} from "@/features/company-intel/lib/industry-averages";
import { db } from "@/shared/db";

const mockCompanyRows = [
  { totalComplaints: 10000, timelyResponseRate: 0.95, disputeRate: 0.08 },
  { totalComplaints: 5000, timelyResponseRate: 0.90, disputeRate: 0.12 },
  { totalComplaints: 2000, timelyResponseRate: 0.85, disputeRate: 0.15 },
  { totalComplaints: 8000, timelyResponseRate: 0.92, disputeRate: 0.10 },
];

describe("computeIndustryAverages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetCache();
  });

  it("computes averages across all company stats rows", async () => {
    (db.select as ReturnType<typeof vi.fn>).mockReturnValue({
      from: vi.fn().mockResolvedValue(mockCompanyRows),
    });

    const avgs = await computeIndustryAverages();

    expect(avgs.companyCount).toBe(4);
    expect(avgs.avgTotalComplaints).toBe(6250); // (10000+5000+2000+8000)/4
    expect(avgs.avgTimelyResponseRate).toBeCloseTo(0.905, 3); // (0.95+0.90+0.85+0.92)/4
    expect(avgs.avgDisputeRate).toBeCloseTo(0.1125, 3); // (0.08+0.12+0.15+0.10)/4
  });

  it("handles empty company stats table", async () => {
    (db.select as ReturnType<typeof vi.fn>).mockReturnValue({
      from: vi.fn().mockResolvedValue([]),
    });

    const avgs = await computeIndustryAverages();

    expect(avgs.companyCount).toBe(0);
    expect(avgs.avgTotalComplaints).toBe(0);
    expect(avgs.avgTimelyResponseRate).toBe(0);
    expect(avgs.avgDisputeRate).toBe(0);
  });
});

describe("computeCompanyComparison", () => {
  it("computes comparison values correctly", () => {
    const companyStats = {
      totalComplaints: 10000,
      timelyResponseRate: 0.95,
      disputeRate: 0.08,
    };

    const industryAvgs: IndustryAverages = {
      avgTotalComplaints: 6250,
      avgTimelyResponseRate: 0.905,
      avgDisputeRate: 0.1125,
      companyCount: 4,
    };

    const comparison = computeCompanyComparison(companyStats, industryAvgs);

    // Higher than average timely response (positive = better)
    expect(comparison.timelyResponseVsAvg).toBeCloseTo(0.045, 3);
    // Lower than average dispute rate (negative = better for consumers)
    expect(comparison.disputeRateVsAvg).toBeCloseTo(-0.0325, 3);
    // More complaints than average
    expect(comparison.complaintVolumeVsAvg).toBe("above_average");
  });

  it("marks below average complaint volume correctly", () => {
    const companyStats = {
      totalComplaints: 1000,
      timelyResponseRate: 0.80,
      disputeRate: 0.20,
    };

    const industryAvgs: IndustryAverages = {
      avgTotalComplaints: 6250,
      avgTimelyResponseRate: 0.905,
      avgDisputeRate: 0.1125,
      companyCount: 4,
    };

    const comparison = computeCompanyComparison(companyStats, industryAvgs);

    expect(comparison.complaintVolumeVsAvg).toBe("below_average");
    expect(comparison.timelyResponseVsAvg).toBeCloseTo(-0.105, 3);
    expect(comparison.disputeRateVsAvg).toBeCloseTo(0.0875, 3);
  });
});
