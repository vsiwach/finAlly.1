"use server";

import { computeIRTScore } from "@/features/checkup/lib/scoring";
import { generateInsights, type Insight } from "@/features/checkup/lib/insights";
import { QUESTIONS } from "@/features/checkup/lib/questions";
import { db } from "@/shared/db";
import { checkupResults } from "@/shared/db/schema/checkup";
import { auth } from "@/features/auth/lib/auth";

export interface AssessmentResult {
  id: string | null;
  score: number;
  rawScore: number;
  insights: Insight[];
  saved: boolean;
}

/**
 * Submit a completed financial well-being assessment.
 *
 * Computes the IRT score, generates personalized insights,
 * and optionally saves to the database if the user is signed in.
 */
export async function submitAssessment(
  responses: number[],
  ageGroup: "18-61" | "62+"
): Promise<AssessmentResult> {
  if (responses.length !== 10) {
    throw new Error("Expected exactly 10 responses");
  }

  // Compute IRT-scaled score
  const score = computeIRTScore(responses, ageGroup);

  // Compute raw score for storage
  const rawScore = responses.reduce((sum, response, index) => {
    const question = QUESTIONS[index];
    const coded = question.isReverseCoded ? 4 - response : response;
    return sum + coded;
  }, 0);

  // Generate personalized insights
  const insights = generateInsights(responses, score);

  // Check if user is authenticated
  let saved = false;
  let resultId: string | null = null;

  try {
    const session = await auth();
    if (session?.user?.id) {
      const [result] = await db
        .insert(checkupResults)
        .values({
          userId: session.user.id,
          responses,
          rawScore,
          irtScore: score,
          ageGroup,
          insights,
          source: "assessment",
        })
        .returning({ id: checkupResults.id });

      saved = true;
      resultId = result.id;
    }
  } catch {
    // If auth or DB fails, still return the score
    // User can take the assessment without being signed in
  }

  return { id: resultId, score, rawScore, insights, saved };
}
