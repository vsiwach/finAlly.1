/**
 * Company report card generator with cache-through to companyStats table.
 * Fetches CFPB complaint data, parses aggregations, and compares against industry.
 */

import { db } from "@/shared/db";
import { companyStats } from "@/shared/db/schema/cfpb";
import { getCompanyAggregations } from "@/shared/lib/cfpb-client";
import {
  computeIndustryAverages,
  computeCompanyComparison,
  type CompanyComparison,
} from "./industry-averages";
import { eq, and, gt } from "drizzle-orm";

export interface ResponseBreakdown {
  closedWithExplanation: number;
  closedWithMonetaryRelief: number;
  closedWithNonMonetaryRelief: number;
  closedWithoutRelief: number;
  inProgress: number;
}

export interface CompanyReportCard {
  companyName: string;
  totalComplaints: number;
  timelyResponseRate: number;
  disputeRate: number;
  responseBreakdown: ResponseBreakdown;
  topProducts: Array<{ name: string; count: number }>;
  topIssues: Array<{ name: string; count: number }>;
  industryComparison: CompanyComparison | null;
  dataAsOf: Date;
}

/** Map CFPB company_response bucket keys to our breakdown keys */
function parseResponseBreakdown(
  buckets: Array<{ key: string; doc_count: number }>
): ResponseBreakdown {
  const breakdown: ResponseBreakdown = {
    closedWithExplanation: 0,
    closedWithMonetaryRelief: 0,
    closedWithNonMonetaryRelief: 0,
    closedWithoutRelief: 0,
    inProgress: 0,
  };

  for (const bucket of buckets) {
    const key = bucket.key.toLowerCase();
    if (key.includes("explanation")) {
      breakdown.closedWithExplanation = bucket.doc_count;
    } else if (key.includes("monetary relief") && !key.includes("non")) {
      breakdown.closedWithMonetaryRelief = bucket.doc_count;
    } else if (key.includes("non-monetary")) {
      breakdown.closedWithNonMonetaryRelief = bucket.doc_count;
    } else if (key.includes("without relief")) {
      breakdown.closedWithoutRelief = bucket.doc_count;
    } else if (key.includes("in progress")) {
      breakdown.inProgress = bucket.doc_count;
    }
  }

  return breakdown;
}

/** Extract top N items from aggregation buckets */
function topBuckets(
  buckets: Array<{ key: string; doc_count: number }>,
  n: number
): Array<{ name: string; count: number }> {
  return buckets.slice(0, n).map((b) => ({ name: b.key, count: b.doc_count }));
}

/** Compute timely response rate from timely aggregation buckets */
function computeTimelyRate(
  buckets: Array<{ key: string; doc_count: number }>
): number {
  const yesCount =
    buckets.find((b) => b.key === "Yes")?.doc_count ?? 0;
  const total = buckets.reduce((sum, b) => sum + b.doc_count, 0);
  return total > 0 ? yesCount / total : 0;
}

/** Compute dispute rate from consumer_disputed aggregation buckets */
function computeDisputeRate(
  buckets: Array<{ key: string; doc_count: number }> | undefined
): number {
  if (!buckets || buckets.length === 0) return 0;
  const yesCount =
    buckets.find((b) => b.key === "Yes")?.doc_count ?? 0;
  const total = buckets.reduce((sum, b) => sum + b.doc_count, 0);
  return total > 0 ? yesCount / total : 0;
}

const CACHE_TTL_DAYS = 7;

/**
 * Get a company report card with cache-through to companyStats.
 * Checks DB cache first (7-day TTL), falls back to CFPB API.
 */
export async function getCompanyReportCard(
  companyName: string
): Promise<CompanyReportCard> {
  // Check cache: fresh if updated within 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - CACHE_TTL_DAYS);

  const cached = await db
    .select()
    .from(companyStats)
    .where(
      and(
        eq(companyStats.companyName, companyName),
        gt(companyStats.lastUpdated, sevenDaysAgo)
      )
    );

  if (cached.length > 0) {
    const row = cached[0];
    let industryComparison: CompanyComparison | null = null;
    try {
      const avgs = await computeIndustryAverages();
      if (avgs.companyCount > 0) {
        industryComparison = computeCompanyComparison(
          {
            totalComplaints: row.totalComplaints,
            timelyResponseRate: row.timelyResponseRate,
            disputeRate: row.disputeRate,
          },
          avgs
        );
      }
    } catch {
      // Industry comparison is best-effort
    }

    return {
      companyName: row.companyName,
      totalComplaints: row.totalComplaints,
      timelyResponseRate: row.timelyResponseRate ?? 0,
      disputeRate: row.disputeRate ?? 0,
      responseBreakdown: (row.responseBreakdown as ResponseBreakdown) ?? {
        closedWithExplanation: 0,
        closedWithMonetaryRelief: 0,
        closedWithNonMonetaryRelief: 0,
        closedWithoutRelief: 0,
        inProgress: 0,
      },
      topProducts:
        (row.topProducts as Array<{ name: string; count: number }>) ?? [],
      topIssues:
        (row.topIssues as Array<{ name: string; count: number }>) ?? [],
      industryComparison,
      dataAsOf: row.lastUpdated ?? new Date(),
    };
  }

  // Cache miss: fetch from CFPB API
  const response = await getCompanyAggregations(companyName);
  const aggs = response.aggregations as Partial<Record<string, { buckets: Array<{ key: string; doc_count: number }> }>>;

  const totalComplaints = response.hits.total;
  const timelyRate = computeTimelyRate(aggs.timely?.buckets ?? []);
  const disputeRate = computeDisputeRate(
    (aggs as Record<string, { buckets: Array<{ key: string; doc_count: number }> }>).consumer_disputed?.buckets
  );
  const responseBreakdown = parseResponseBreakdown(
    aggs.company_response?.buckets ?? []
  );
  const topProducts = topBuckets(aggs.product?.buckets ?? [], 5);
  const topIssues = topBuckets(aggs.issue?.buckets ?? [], 5);

  // Upsert to companyStats cache
  const now = new Date();
  try {
    await db
      .insert(companyStats)
      .values({
        companyName,
        totalComplaints,
        timelyResponseRate: timelyRate,
        disputeRate,
        topProducts,
        topIssues,
        responseBreakdown,
        lastUpdated: now,
      })
      .onConflictDoUpdate({
        target: companyStats.companyName,
        set: {
          totalComplaints,
          timelyResponseRate: timelyRate,
          disputeRate,
          topProducts,
          topIssues,
          responseBreakdown,
          lastUpdated: now,
        },
      });
  } catch {
    // Cache write failure is non-fatal
  }

  // Compute industry comparison (best-effort)
  let industryComparison: CompanyComparison | null = null;
  try {
    const avgs = await computeIndustryAverages();
    if (avgs.companyCount > 0) {
      industryComparison = computeCompanyComparison(
        { totalComplaints, timelyResponseRate: timelyRate, disputeRate },
        avgs
      );
    }
  } catch {
    // Best-effort
  }

  return {
    companyName,
    totalComplaints,
    timelyResponseRate: timelyRate,
    disputeRate,
    responseBreakdown,
    topProducts,
    topIssues,
    industryComparison,
    dataAsOf: now,
  };
}
