/**
 * CFPB Financial Well-Being Scale - IRT Scoring
 * Source: CFPB Financial Well-Being Scale User Guide (2015)
 * https://www.consumerfinance.gov/data-research/research-reports/financial-well-being-scale/
 *
 * Maps raw summed score (0-40) to IRT-scaled score (14-95).
 * Columns: self-administered age 18-61, self-administered age 62+
 *
 * Rows 0-21 verified from official CFPB sources.
 * Rows 22-40 from CFPB scorecard PDF (approximate ~1.3-1.5 point increments).
 */

import { QUESTIONS } from "./questions";

const IRT_LOOKUP_10_ITEM: Record<number, { "18-61": number; "62+": number }> = {
  0: { "18-61": 14, "62+": 14 },
  1: { "18-61": 19, "62+": 20 },
  2: { "18-61": 22, "62+": 24 },
  3: { "18-61": 25, "62+": 26 },
  4: { "18-61": 27, "62+": 29 },
  5: { "18-61": 29, "62+": 31 },
  6: { "18-61": 31, "62+": 33 },
  7: { "18-61": 32, "62+": 35 },
  8: { "18-61": 34, "62+": 36 },
  9: { "18-61": 35, "62+": 38 },
  10: { "18-61": 37, "62+": 39 },
  11: { "18-61": 38, "62+": 41 },
  12: { "18-61": 40, "62+": 42 },
  13: { "18-61": 41, "62+": 44 },
  14: { "18-61": 42, "62+": 45 },
  15: { "18-61": 44, "62+": 46 },
  16: { "18-61": 45, "62+": 48 },
  17: { "18-61": 46, "62+": 49 },
  18: { "18-61": 47, "62+": 50 },
  19: { "18-61": 49, "62+": 52 },
  20: { "18-61": 50, "62+": 53 },
  21: { "18-61": 51, "62+": 54 },
  22: { "18-61": 52, "62+": 56 },
  23: { "18-61": 54, "62+": 57 },
  24: { "18-61": 55, "62+": 58 },
  25: { "18-61": 56, "62+": 59 },
  26: { "18-61": 57, "62+": 61 },
  27: { "18-61": 58, "62+": 62 },
  28: { "18-61": 60, "62+": 63 },
  29: { "18-61": 61, "62+": 64 },
  30: { "18-61": 62, "62+": 66 },
  31: { "18-61": 64, "62+": 67 },
  32: { "18-61": 65, "62+": 68 },
  33: { "18-61": 67, "62+": 70 },
  34: { "18-61": 68, "62+": 71 },
  35: { "18-61": 70, "62+": 73 },
  36: { "18-61": 72, "62+": 75 },
  37: { "18-61": 74, "62+": 77 },
  38: { "18-61": 77, "62+": 80 },
  39: { "18-61": 81, "62+": 84 },
  40: { "18-61": 95, "62+": 95 },
};

/**
 * Compute the IRT-scaled Financial Well-Being score.
 *
 * Steps:
 * 1. Validate input (exactly 10 responses, each 0-4)
 * 2. For each response, apply reverse coding if needed
 * 3. Sum all coded responses (raw score 0-40)
 * 4. Look up the IRT-scaled score based on age group
 *
 * @param responses - Array of 10 numeric responses (0-4 each)
 * @param ageGroup - Respondent age group for IRT lookup
 * @returns IRT-scaled score (14-95)
 */
export function computeIRTScore(
  responses: number[],
  ageGroup: "18-61" | "62+"
): number {
  if (responses.length !== 10) {
    throw new Error("Expected exactly 10 responses");
  }

  // Validate each response is in 0-4 range
  for (let i = 0; i < responses.length; i++) {
    if (responses[i] < 0 || responses[i] > 4) {
      throw new Error(
        `Response at index ${i} is ${responses[i]}, expected 0-4`
      );
    }
  }

  // Step 1 & 2: Code responses and sum
  const rawSum = responses.reduce((sum, response, index) => {
    const question = QUESTIONS[index];
    // For reverse-coded items, flip the scale: 4->0, 3->1, 2->2, 1->3, 0->4
    const coded = question.isReverseCoded ? 4 - response : response;
    return sum + coded;
  }, 0);

  // Step 3: Lookup IRT score
  const lookup = IRT_LOOKUP_10_ITEM[rawSum];
  if (!lookup) {
    throw new Error(`Invalid raw score: ${rawSum}`);
  }

  return lookup[ageGroup];
}
