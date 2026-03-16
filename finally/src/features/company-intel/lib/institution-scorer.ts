/**
 * Auto-scores a user's connected financial institutions using CFPB complaint data.
 * Resolves Plaid institution names to CFPB legal entities, then fetches report cards.
 */

import { db } from "@/shared/db";
import { plaidItems } from "@/shared/db/schema/plaid";
import { eq } from "drizzle-orm";
import { resolveCfpbName } from "./institution-map";
import {
  getCompanyReportCard,
  type CompanyReportCard,
} from "./report-card";

export interface InstitutionScore {
  institutionName: string;
  cfpbName: string | null;
  reportCard: CompanyReportCard | null;
}

/**
 * Score all connected institutions for a user.
 * Uses Promise.allSettled so one bank failure doesn't block others.
 */
export async function scoreConnectedInstitutions(
  userId: string
): Promise<InstitutionScore[]> {
  // Get distinct institution names for this user
  const institutions = await db
    .selectDistinct({ institutionName: plaidItems.institutionName })
    .from(plaidItems)
    .where(eq(plaidItems.userId, userId));

  if (institutions.length === 0) return [];

  // Resolve and score each institution in parallel
  const results = await Promise.allSettled(
    institutions.map(async (inst) => {
      const name = inst.institutionName;
      if (!name) {
        return {
          institutionName: "Unknown",
          cfpbName: null,
          reportCard: null,
        } satisfies InstitutionScore;
      }

      const cfpbName = await resolveCfpbName(name);
      if (!cfpbName) {
        return {
          institutionName: name,
          cfpbName: null,
          reportCard: null,
        } satisfies InstitutionScore;
      }

      let reportCard: CompanyReportCard | null = null;
      try {
        reportCard = await getCompanyReportCard(cfpbName);
      } catch {
        // Report card fetch failed; return score with null reportCard
      }
      return {
        institutionName: name,
        cfpbName,
        reportCard,
      } satisfies InstitutionScore;
    })
  );

  // Map settled results: fulfilled -> value, rejected -> null reportCard
  return results.map((result, idx) => {
    if (result.status === "fulfilled") {
      return result.value;
    }
    // On rejection, return a score with null reportCard
    const name = institutions[idx].institutionName ?? "Unknown";
    // Try to extract cfpbName if the error happened after resolution
    return {
      institutionName: name,
      cfpbName: null,
      reportCard: null,
    };
  });
}
