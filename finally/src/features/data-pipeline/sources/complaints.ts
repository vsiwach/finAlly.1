/**
 * Complaint data ingestion module.
 * Fetches top company complaint aggregations and stores in companyStats table.
 */

import { db } from "@/shared/db";
import { companyStats } from "@/shared/db/schema/cfpb";
import { searchComplaints } from "@/shared/lib/cfpb-client";
import { withRetry, logProgress } from "../lib/ingest";

/**
 * Ingest company complaint statistics from the CFPB Complaint API.
 * Fetches aggregation data for top companies and stores summary stats.
 */
export async function ingestCompanyStats(): Promise<number> {
  logProgress("complaints", "Starting company stats ingestion...");

  // Fetch with aggregations to get top companies
  const response = await withRetry(() =>
    searchComplaints({
      size: 0,
      no_aggs: false,
    })
  );

  const companyBuckets =
    (response.aggregations as Record<string, { buckets: Array<{ key: string; doc_count: number }> }>)
      ?.company?.buckets ?? [];

  logProgress(
    "complaints",
    `Found ${companyBuckets.length} companies in aggregation`
  );

  let ingested = 0;

  for (const bucket of companyBuckets.slice(0, 50)) {
    try {
      // Fetch detailed aggregations for each company
      const companyData = await withRetry(() =>
        searchComplaints({
          company: bucket.key,
          size: 0,
          no_aggs: false,
        })
      );

      const aggs = companyData.aggregations as Record<
        string,
        { buckets: Array<{ key: string; doc_count: number }> }
      >;

      const timelyBuckets = aggs?.timely?.buckets ?? [];
      const totalTimely = timelyBuckets.reduce((s, b) => s + b.doc_count, 0);
      const yesTimely =
        timelyBuckets.find((b) => b.key === "Yes")?.doc_count ?? 0;
      const timelyRate = totalTimely > 0 ? yesTimely / totalTimely : null;

      const disputeBuckets = aggs?.consumer_disputed?.buckets ?? [];
      const totalDisputed = disputeBuckets.reduce(
        (s, b) => s + b.doc_count,
        0
      );
      const yesDisputed =
        disputeBuckets.find((b) => b.key === "Yes")?.doc_count ?? 0;
      const disputeRate =
        totalDisputed > 0 ? yesDisputed / totalDisputed : null;

      await db
        .insert(companyStats)
        .values({
          companyName: bucket.key,
          totalComplaints: bucket.doc_count,
          timelyResponseRate: timelyRate,
          disputeRate: disputeRate,
          topProducts: aggs?.product?.buckets?.slice(0, 10) ?? [],
          topIssues: aggs?.issue?.buckets?.slice(0, 10) ?? [],
          responseBreakdown: aggs?.company_response?.buckets ?? [],
        })
        .onConflictDoNothing();

      ingested++;
    } catch (error) {
      console.error(
        `[ingest:complaints] Failed to ingest ${bucket.key}:`,
        error
      );
    }
  }

  logProgress("complaints", `Ingested ${ingested} company stats`);
  return ingested;
}
