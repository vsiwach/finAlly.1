"use server";

import { db } from "@/shared/db";
import { wellBeingSurvey } from "@/shared/db/schema/cfpb";
import { eq } from "drizzle-orm";

/**
 * Retrieve benchmark data from the well-being survey table
 * for a specific demographic segment.
 *
 * @param demographicType - Which demographic dimension to query
 * @param value - The specific demographic value (e.g., "18-24", "50k-75k")
 * @returns Benchmark data or null if not found
 */
export async function getBenchmarks(
  demographicType: "age" | "income" | "education",
  value: string
): Promise<{
  scoreMean: number | null;
  scoreMedian: number | null;
  sampleSize: number | null;
} | null> {
  const columnMap = {
    age: wellBeingSurvey.ageGroup,
    income: wellBeingSurvey.incomeLevel,
    education: wellBeingSurvey.educationLevel,
  } as const;

  const column = columnMap[demographicType];

  const rows = await db
    .select({
      scoreMean: wellBeingSurvey.scoreMean,
      scoreMedian: wellBeingSurvey.scoreMedian,
      sampleSize: wellBeingSurvey.sampleSize,
    })
    .from(wellBeingSurvey)
    .where(eq(column, value));

  if (rows.length === 0) {
    return null;
  }

  return rows[0];
}
