/**
 * Industry average computation from the companyStats table.
 * Used to compare individual company metrics against the broader industry.
 */

import { db } from "@/shared/db";
import { companyStats } from "@/shared/db/schema/cfpb";

export interface IndustryAverages {
  avgTimelyResponseRate: number;
  avgDisputeRate: number;
  avgTotalComplaints: number;
  companyCount: number;
}

export interface CompanyComparison {
  complaintVolumeVsAvg: "above_average" | "below_average" | "average";
  timelyResponseVsAvg: number;
  disputeRateVsAvg: number;
}

/** Module-level cache with 1-hour TTL */
let cachedAverages: IndustryAverages | null = null;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

/** Reset the in-memory cache. Exported for testing only. */
export function _resetCache(): void {
  cachedAverages = null;
  cacheTimestamp = 0;
}

/**
 * Compute industry averages from all companyStats rows.
 * Results are cached in memory for 1 hour.
 */
export async function computeIndustryAverages(): Promise<IndustryAverages> {
  const now = Date.now();
  if (cachedAverages && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedAverages;
  }

  const rows = await db
    .select({
      totalComplaints: companyStats.totalComplaints,
      timelyResponseRate: companyStats.timelyResponseRate,
      disputeRate: companyStats.disputeRate,
    })
    .from(companyStats);

  if (rows.length === 0) {
    const empty: IndustryAverages = {
      avgTimelyResponseRate: 0,
      avgDisputeRate: 0,
      avgTotalComplaints: 0,
      companyCount: 0,
    };
    cachedAverages = empty;
    cacheTimestamp = now;
    return empty;
  }

  const totals = rows.reduce(
    (acc, row) => ({
      complaints: acc.complaints + row.totalComplaints,
      timely: acc.timely + (row.timelyResponseRate ?? 0),
      dispute: acc.dispute + (row.disputeRate ?? 0),
    }),
    { complaints: 0, timely: 0, dispute: 0 }
  );

  const averages: IndustryAverages = {
    avgTotalComplaints: totals.complaints / rows.length,
    avgTimelyResponseRate: totals.timely / rows.length,
    avgDisputeRate: totals.dispute / rows.length,
    companyCount: rows.length,
  };

  cachedAverages = averages;
  cacheTimestamp = now;
  return averages;
}

/**
 * Compare a company's stats against industry averages.
 */
export function computeCompanyComparison(
  company: {
    totalComplaints: number;
    timelyResponseRate: number | null;
    disputeRate: number | null;
  },
  industryAvgs: IndustryAverages
): CompanyComparison {
  const complaintVolumeVsAvg =
    company.totalComplaints > industryAvgs.avgTotalComplaints
      ? "above_average"
      : company.totalComplaints < industryAvgs.avgTotalComplaints
        ? "below_average"
        : "average";

  return {
    complaintVolumeVsAvg,
    timelyResponseVsAvg:
      (company.timelyResponseRate ?? 0) - industryAvgs.avgTimelyResponseRate,
    disputeRateVsAvg:
      (company.disputeRate ?? 0) - industryAvgs.avgDisputeRate,
  };
}
