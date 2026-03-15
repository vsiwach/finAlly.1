/**
 * HMDA (Home Mortgage Disclosure Act) data ingestion module.
 *
 * Uses the HMDA Data Browser API for aggregated mortgage data.
 * Avoids downloading full CSV datasets (millions of records, GBs of data)
 * in favor of summary aggregations suitable for serverless functions.
 */

import { db } from "@/shared/db";
import { hmdaData } from "@/shared/db/schema/cfpb";
import { withRetry, logProgress } from "../lib/ingest";

const HMDA_API_BASE =
  "https://ffiec.cfpb.gov/v2/data-browser-api/view/nationwide/aggregations";

export interface HmdaAggregationParams {
  year: number;
  state?: string;
  actions_taken?: string;
  loan_purposes?: string;
  loan_types?: string;
}

export interface HmdaAggregationResult {
  aggregations: Array<{
    loan_purpose?: string;
    loan_type?: string;
    count: number;
    sum?: number;
    [key: string]: unknown;
  }>;
}

/**
 * Fetch aggregated HMDA data from the Data Browser API.
 * Returns summary statistics, NOT individual loan records.
 */
export async function fetchHmdaAggregations(
  params: HmdaAggregationParams
): Promise<HmdaAggregationResult> {
  const url = new URL(HMDA_API_BASE);
  url.searchParams.set("years", String(params.year));

  if (params.state) {
    url.searchParams.set("states", params.state);
  }
  if (params.actions_taken) {
    url.searchParams.set("actions_taken", params.actions_taken);
  }
  if (params.loan_purposes) {
    url.searchParams.set("loan_purposes", params.loan_purposes);
  }
  if (params.loan_types) {
    url.searchParams.set("loan_types", params.loan_types);
  }

  const res = await fetch(url.toString());

  if (!res.ok) {
    throw new Error(`HMDA API error: ${res.status}`);
  }

  return res.json();
}

/**
 * Ingest HMDA summary aggregation data for recent years.
 * Fetches by state and loan purpose to build a queryable dataset
 * without overwhelming serverless function limits.
 */
export async function ingestHmdaData(): Promise<number> {
  logProgress("hmda", "Starting HMDA data ingestion...");

  const states = [
    "CA", "TX", "FL", "NY", "PA", "IL", "OH", "GA", "NC", "MI",
    "NJ", "VA", "WA", "AZ", "MA", "TN", "IN", "MO", "MD", "WI",
  ];

  const years = [2022, 2023];
  let ingested = 0;

  for (const year of years) {
    for (const state of states) {
      try {
        const result = await withRetry(() =>
          fetchHmdaAggregations({ year, state })
        );

        for (const agg of result.aggregations) {
          await db
            .insert(hmdaData)
            .values({
              year,
              state,
              loanPurpose: agg.loan_purpose ?? null,
              loanType: agg.loan_type ?? null,
              aggregationData: agg,
            })
            .onConflictDoNothing();

          ingested++;
        }
      } catch (error) {
        console.error(
          `[ingest:hmda] Failed to fetch ${year}/${state}:`,
          error
        );
      }
    }
  }

  logProgress("hmda", `Ingested ${ingested} HMDA aggregation records`);
  return ingested;
}
