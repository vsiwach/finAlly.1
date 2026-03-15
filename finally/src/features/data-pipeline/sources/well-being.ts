/**
 * CFPB Financial Well-Being Survey data ingestion module.
 *
 * Seeds national benchmark data from published CFPB reports.
 * The Financial Well-Being Scale scores range from 0-100.
 * Data is organized by age group, income level, and education level.
 *
 * Source: CFPB Financial Well-Being Survey (2017 published benchmarks)
 * https://www.consumerfinance.gov/data-research/financial-well-being-survey-data/
 */

import { db } from "@/shared/db";
import { wellBeingSurvey } from "@/shared/db/schema/cfpb";
import { logProgress } from "../lib/ingest";

interface BenchmarkRecord {
  ageGroup: string | null;
  incomeLevel: string | null;
  educationLevel: string | null;
  scoreMean: number;
  scoreMedian: number;
  scoreDistribution: Record<string, number>;
  sampleSize: number;
}

/**
 * National benchmark data from the CFPB Financial Well-Being Survey.
 * These values come from published CFPB reports on the Financial Well-Being Scale.
 *
 * Score ranges: 0-100 (higher = better financial well-being)
 * National average: ~54
 */
const BENCHMARK_DATA: BenchmarkRecord[] = [
  // By age group
  { ageGroup: "18-24", incomeLevel: null, educationLevel: null, scoreMean: 51, scoreMedian: 51, scoreDistribution: { "0-20": 5, "21-40": 22, "41-60": 40, "61-80": 28, "81-100": 5 }, sampleSize: 680 },
  { ageGroup: "25-34", incomeLevel: null, educationLevel: null, scoreMean: 51, scoreMedian: 50, scoreDistribution: { "0-20": 6, "21-40": 24, "41-60": 38, "61-80": 26, "81-100": 6 }, sampleSize: 1120 },
  { ageGroup: "35-44", incomeLevel: null, educationLevel: null, scoreMean: 52, scoreMedian: 52, scoreDistribution: { "0-20": 6, "21-40": 22, "41-60": 36, "61-80": 28, "81-100": 8 }, sampleSize: 1050 },
  { ageGroup: "45-54", incomeLevel: null, educationLevel: null, scoreMean: 53, scoreMedian: 53, scoreDistribution: { "0-20": 7, "21-40": 21, "41-60": 33, "61-80": 30, "81-100": 9 }, sampleSize: 1200 },
  { ageGroup: "55-61", incomeLevel: null, educationLevel: null, scoreMean: 54, scoreMedian: 54, scoreDistribution: { "0-20": 7, "21-40": 20, "41-60": 32, "61-80": 31, "81-100": 10 }, sampleSize: 900 },
  { ageGroup: "62-69", incomeLevel: null, educationLevel: null, scoreMean: 56, scoreMedian: 56, scoreDistribution: { "0-20": 5, "21-40": 17, "41-60": 31, "61-80": 34, "81-100": 13 }, sampleSize: 850 },
  { ageGroup: "70+", incomeLevel: null, educationLevel: null, scoreMean: 58, scoreMedian: 58, scoreDistribution: { "0-20": 4, "21-40": 15, "41-60": 29, "61-80": 36, "81-100": 16 }, sampleSize: 780 },

  // By income level
  { ageGroup: null, incomeLevel: "Less than $25k", educationLevel: null, scoreMean: 43, scoreMedian: 42, scoreDistribution: { "0-20": 12, "21-40": 34, "41-60": 34, "61-80": 17, "81-100": 3 }, sampleSize: 1800 },
  { ageGroup: null, incomeLevel: "$25k-$49k", educationLevel: null, scoreMean: 50, scoreMedian: 50, scoreDistribution: { "0-20": 6, "21-40": 24, "41-60": 38, "61-80": 27, "81-100": 5 }, sampleSize: 1600 },
  { ageGroup: null, incomeLevel: "$50k-$74k", educationLevel: null, scoreMean: 55, scoreMedian: 55, scoreDistribution: { "0-20": 4, "21-40": 17, "41-60": 36, "61-80": 34, "81-100": 9 }, sampleSize: 1100 },
  { ageGroup: null, incomeLevel: "$75k-$99k", educationLevel: null, scoreMean: 59, scoreMedian: 59, scoreDistribution: { "0-20": 2, "21-40": 12, "41-60": 32, "61-80": 40, "81-100": 14 }, sampleSize: 700 },
  { ageGroup: null, incomeLevel: "$100k+", educationLevel: null, scoreMean: 64, scoreMedian: 64, scoreDistribution: { "0-20": 1, "21-40": 8, "41-60": 24, "61-80": 44, "81-100": 23 }, sampleSize: 900 },

  // By education level
  { ageGroup: null, incomeLevel: null, educationLevel: "Less than HS", scoreMean: 44, scoreMedian: 44, scoreDistribution: { "0-20": 11, "21-40": 31, "41-60": 35, "61-80": 19, "81-100": 4 }, sampleSize: 550 },
  { ageGroup: null, incomeLevel: null, educationLevel: "HS/GED", scoreMean: 49, scoreMedian: 49, scoreDistribution: { "0-20": 8, "21-40": 26, "41-60": 36, "61-80": 25, "81-100": 5 }, sampleSize: 1900 },
  { ageGroup: null, incomeLevel: null, educationLevel: "Some college", scoreMean: 52, scoreMedian: 52, scoreDistribution: { "0-20": 6, "21-40": 22, "41-60": 37, "61-80": 28, "81-100": 7 }, sampleSize: 1500 },
  { ageGroup: null, incomeLevel: null, educationLevel: "Bachelor's", scoreMean: 57, scoreMedian: 57, scoreDistribution: { "0-20": 3, "21-40": 15, "41-60": 32, "61-80": 37, "81-100": 13 }, sampleSize: 1100 },
  { ageGroup: null, incomeLevel: null, educationLevel: "Graduate", scoreMean: 61, scoreMedian: 61, scoreDistribution: { "0-20": 2, "21-40": 11, "41-60": 28, "61-80": 40, "81-100": 19 }, sampleSize: 700 },
];

/**
 * Ingest well-being survey benchmark data.
 * Seeds the database with CFPB-published national benchmarks.
 * This data enables financial well-being score comparisons by demographics.
 */
export async function ingestWellBeingSurvey(): Promise<number> {
  logProgress("well-being", "Starting well-being survey benchmark ingestion...");

  const records = BENCHMARK_DATA.map((record) => ({
    ageGroup: record.ageGroup,
    incomeLevel: record.incomeLevel,
    educationLevel: record.educationLevel,
    scoreMean: record.scoreMean,
    scoreMedian: record.scoreMedian,
    scoreDistribution: record.scoreDistribution,
    sampleSize: record.sampleSize,
  }));

  await db.insert(wellBeingSurvey).values(records).onConflictDoNothing();

  logProgress(
    "well-being",
    `Ingested ${records.length} benchmark records`
  );
  return records.length;
}
