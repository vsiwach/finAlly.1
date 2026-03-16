import { db } from "@/shared/db";
import { nonbankRegistry } from "@/shared/db/schema/cfpb";
import { getTransactions } from "@/features/accounts/lib/plaid-transactions";
import { getAccountsGroupedByInstitution } from "@/features/accounts/lib/plaid-link";
import { ALL_DETECTORS } from "./detectors";
import { persistNewIssues, getIssuesForUser } from "./detection-queries";
import type { DetectorContext, DetectedIssue, AccountInfo } from "./types";
import { DEFAULT_CONTEXT } from "./types";

/**
 * Build detector context: query nonbank registry for enforcement entities,
 * combine with hardcoded industry averages.
 */
async function buildDetectorContext(): Promise<DetectorContext> {
  let enforcementEntities: string[] = [];

  try {
    const rows = await db
      .select({ entityName: nonbankRegistry.entityName })
      .from(nonbankRegistry);
    enforcementEntities = rows.map((r) => r.entityName);
  } catch {
    // If table doesn't exist or query fails, continue with empty list
    enforcementEntities = [];
  }

  return {
    ...DEFAULT_CONTEXT,
    enforcementEntities,
  };
}

/**
 * Flatten grouped accounts into individual AccountInfo entries.
 */
function flattenAccounts(
  groups: Awaited<ReturnType<typeof getAccountsGroupedByInstitution>>
): AccountInfo[] {
  return groups.flatMap((group) =>
    group.accounts.map((acc) => ({
      id: acc.id,
      name: acc.name,
      type: acc.type,
      subtype: acc.subtype,
      currentBalance: acc.currentBalance,
      availableBalance: acc.availableBalance,
      creditLimit: acc.creditLimit,
      mask: acc.mask,
      institutionName: group.institutionName,
    }))
  );
}

/**
 * Run all detectors against a user's transactions and accounts.
 * Persists deduplicated issues and returns all (new + existing).
 */
export async function runDetection(userId: string) {
  // Fetch user data
  const [{ transactions }, accountGroups, context] = await Promise.all([
    getTransactions(userId, { limit: 1000 }),
    getAccountsGroupedByInstitution(userId),
    buildDetectorContext(),
  ]);

  const accounts = flattenAccounts(accountGroups);

  // Run all detectors
  const allIssues: DetectedIssue[] = [];
  for (const detector of ALL_DETECTORS) {
    try {
      const issues = detector(transactions, accounts, context);
      allIssues.push(...issues);
    } catch (err) {
      console.error("Detector error:", err);
      // Continue with other detectors
    }
  }

  // Persist new issues (deduplication via fingerprint)
  await persistNewIssues(userId, allIssues);

  // Return all issues for this user
  return getIssuesForUser(userId);
}
