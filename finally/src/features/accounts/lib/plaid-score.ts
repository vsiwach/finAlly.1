import { eq, and, gte, sql } from "drizzle-orm";
import { db } from "@/shared/db";
import {
  plaidItems,
  plaidAccounts,
  plaidTransactions,
} from "@/shared/db/schema/plaid";
import { checkupResults } from "@/shared/db/schema/checkup";

/**
 * Compute a Plaid-based financial well-being score (0-100).
 *
 * Components:
 * - Savings ratio: total savings balances / total balances (higher = better)
 * - Debt-to-asset ratio: credit used / credit limit (lower = better)
 * - Fee frequency: bank fee transactions / total transactions in 90 days (lower = better)
 *
 * Writes result to checkupResults with source='plaid' (satisfies SCORE-04).
 */
export async function computePlaidWellBeingScore(
  userId: string
): Promise<number> {
  // Get all accounts for user via items
  const items = await db.query.plaidItems.findMany({
    where: eq(plaidItems.userId, userId),
    with: {
      accounts: true,
    },
  });

  const allAccounts = items.flatMap((item) => item.accounts);

  if (allAccounts.length === 0) {
    return 0;
  }

  // 1. Savings ratio (0-40 points)
  let totalBalance = 0;
  let savingsBalance = 0;
  for (const acct of allAccounts) {
    const bal = acct.currentBalance ?? 0;
    if (bal > 0) {
      totalBalance += bal;
      if (acct.subtype === "savings" || acct.subtype === "money market") {
        savingsBalance += bal;
      }
    }
  }
  const savingsRatio = totalBalance > 0 ? savingsBalance / totalBalance : 0;
  const savingsScore = Math.min(40, Math.round(savingsRatio * 80)); // Max 40 points

  // 2. Debt-to-asset ratio (0-30 points)
  let totalCreditUsed = 0;
  let totalCreditLimit = 0;
  for (const acct of allAccounts) {
    if (acct.type === "credit" && acct.creditLimit && acct.creditLimit > 0) {
      totalCreditLimit += acct.creditLimit;
      totalCreditUsed += acct.currentBalance ?? 0;
    }
  }
  const debtRatio =
    totalCreditLimit > 0 ? totalCreditUsed / totalCreditLimit : 0;
  const debtScore = Math.max(0, Math.round(30 * (1 - debtRatio)));

  // 3. Fee frequency in last 90 days (0-30 points)
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  const dateStr = ninetyDaysAgo.toISOString().split("T")[0];

  const accountIds = allAccounts.map((a) => a.id);

  let feeScore = 30; // Default full points if no transactions
  if (accountIds.length > 0) {
    // Count total and fee transactions
    const [txnCounts] = await db
      .select({
        total: sql<number>`count(*)`,
        fees: sql<number>`count(*) filter (where ${plaidTransactions.categoryPrimary} = 'BANK_FEES')`,
      })
      .from(plaidTransactions)
      .where(
        and(
          sql`${plaidTransactions.plaidAccountId} in (${sql.join(
            accountIds.map((id) => sql`${id}`),
            sql`, `
          )})`,
          gte(plaidTransactions.date, dateStr)
        )
      );

    if (txnCounts && txnCounts.total > 0) {
      const feeRatio = txnCounts.fees / txnCounts.total;
      feeScore = Math.max(0, Math.round(30 * (1 - feeRatio * 10))); // Penalize heavily
    }
  }

  const totalScore = Math.min(100, Math.max(0, savingsScore + debtScore + feeScore));

  // Upsert into checkupResults with source='plaid'
  await db
    .insert(checkupResults)
    .values({
      userId,
      responses: {},
      rawScore: totalScore,
      irtScore: totalScore,
      ageGroup: "all",
      source: "plaid",
      insights: {
        savingsRatio: Math.round(savingsRatio * 100),
        debtRatio: Math.round(debtRatio * 100),
        savingsScore,
        debtScore,
        feeScore,
      },
    });

  return totalScore;
}
