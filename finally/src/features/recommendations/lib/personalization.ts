/**
 * User profile building from Plaid data and issue detection.
 * Personalizes recommendations by user's financial situation.
 */

import { getAccountsGroupedByInstitution } from "@/features/accounts/lib/plaid-link";
import { getIssuesForUser } from "@/features/detection/lib/detection-queries";
import type { UserFinancialProfile, ProductScore } from "./types";

/**
 * Build a user financial profile from Plaid accounts, transactions, and detected issues.
 */
export async function buildUserProfile(
  userId: string
): Promise<UserFinancialProfile> {
  // Fetch accounts grouped by institution
  const institutions = await getAccountsGroupedByInstitution(userId);

  // Fetch detected issues for this user
  const issues = await getIssuesForUser(userId, { limit: 100 });

  // Analyze account types
  let hasCheckingAccount = false;
  let hasCreditCard = false;
  let hasMortgage = false;
  let hasStudentLoan = false;
  let totalBalance = 0;
  const connectedInstitutions: string[] = [];

  for (const inst of institutions) {
    if (inst.institutionName) {
      connectedInstitutions.push(inst.institutionName);
    }

    for (const account of inst.accounts) {
      // Sum balances
      if (account.currentBalance != null) {
        totalBalance += Math.abs(account.currentBalance);
      }

      // Detect account types
      const type = account.type?.toLowerCase() ?? "";
      const subtype = account.subtype?.toLowerCase() ?? "";

      if (type === "depository" && (subtype === "checking" || subtype.includes("checking"))) {
        hasCheckingAccount = true;
      }
      if (type === "credit" || subtype === "credit card") {
        hasCreditCard = true;
      }
      if (type === "loan" && subtype === "mortgage") {
        hasMortgage = true;
      }
      if (type === "loan" && (subtype === "student" || subtype.includes("student"))) {
        hasStudentLoan = true;
      }
    }
  }

  // Extract unique detected issue types
  const detectedIssueTypes = [...new Set(issues.map((i) => i.type))];

  return {
    hasCheckingAccount,
    hasCreditCard,
    hasMortgage,
    hasStudentLoan,
    totalBalance,
    avgMonthlySpend: 0, // Would need transaction aggregation; deferred
    detectedIssueTypes,
    connectedInstitutions,
  };
}

/**
 * Filter and re-rank products by relevance to user's profile.
 * - Deprioritize products from user's current institutions (they want alternatives)
 * - Boost if user has detected issues with current provider
 */
export function filterByRelevance(
  products: ProductScore[],
  profile: UserFinancialProfile
): ProductScore[] {
  const normalizedInstitutions = new Set(
    profile.connectedInstitutions.map((n) => n.toLowerCase())
  );
  const hasIssues = profile.detectedIssueTypes.length > 0;

  return [...products]
    .map((product) => {
      let adjustedScore = product.overallScore;
      const isCurrentInstitution = normalizedInstitutions.has(
        product.companyName.toLowerCase()
      );

      // Deprioritize current institutions: user likely wants alternatives
      if (isCurrentInstitution) {
        adjustedScore -= 15;
      }

      // If user has detected issues, boost alternatives even more
      if (hasIssues && !isCurrentInstitution) {
        adjustedScore += 5;
      }

      return { ...product, overallScore: Math.max(0, Math.min(100, adjustedScore)) };
    })
    .sort((a, b) => b.overallScore - a.overallScore);
}
