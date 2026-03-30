import { db } from "@/shared/db";
import { detectedIssues } from "@/shared/db/schema/detection";
import {
  plaidItems,
  plaidAccounts,
  plaidTransactions,
} from "@/shared/db/schema/plaid";
import { eq, and, desc, sql } from "drizzle-orm";
import type { StepDefinition } from "./types";

/**
 * Fetches detected issue and related Plaid transactions for pre-filling
 * the dispute workflow.
 */
export async function getDisputePreFillData(
  userId: string,
  issueId?: string
) {
  // Fetch the specific issue if provided, otherwise the most recent
  const issueRows = issueId
    ? await db
        .select()
        .from(detectedIssues)
        .where(
          and(eq(detectedIssues.id, issueId), eq(detectedIssues.userId, userId))
        )
        .limit(1)
    : await db
        .select()
        .from(detectedIssues)
        .where(eq(detectedIssues.userId, userId))
        .orderBy(desc(detectedIssues.createdAt))
        .limit(1);

  const issue = issueRows[0] ?? null;

  // Fetch recent transactions from the user's accounts
  const transactions = await db
    .select({
      id: plaidTransactions.id,
      amount: plaidTransactions.amount,
      date: plaidTransactions.date,
      name: plaidTransactions.name,
      merchantName: plaidTransactions.merchantName,
      categoryPrimary: plaidTransactions.categoryPrimary,
    })
    .from(plaidTransactions)
    .innerJoin(
      plaidAccounts,
      eq(plaidTransactions.plaidAccountId, plaidAccounts.id)
    )
    .innerJoin(plaidItems, eq(plaidAccounts.plaidItemId, plaidItems.id))
    .where(eq(plaidItems.userId, userId))
    .orderBy(desc(plaidTransactions.date))
    .limit(50);

  return { issue, transactions };
}

/**
 * Fetches user's current credit card accounts for needs assessment pre-fill.
 */
export async function getCreditCardPreFillData(userId: string) {
  const accounts = await db
    .select({
      id: plaidAccounts.id,
      name: plaidAccounts.name,
      officialName: plaidAccounts.officialName,
      type: plaidAccounts.type,
      subtype: plaidAccounts.subtype,
      currentBalance: plaidAccounts.currentBalance,
      creditLimit: plaidAccounts.creditLimit,
      institutionName: plaidItems.institutionName,
    })
    .from(plaidAccounts)
    .innerJoin(plaidItems, eq(plaidAccounts.plaidItemId, plaidItems.id))
    .where(
      and(
        eq(plaidItems.userId, userId),
        eq(plaidAccounts.type, "credit")
      )
    );

  return { accounts };
}

/**
 * Fetches user's income estimate, account balances, and debt estimates
 * from Plaid data for mortgage readiness pre-fill.
 */
export async function getMortgagePreFillData(userId: string) {
  // Get all accounts with balances
  const accounts = await db
    .select({
      id: plaidAccounts.id,
      name: plaidAccounts.name,
      type: plaidAccounts.type,
      subtype: plaidAccounts.subtype,
      currentBalance: plaidAccounts.currentBalance,
      availableBalance: plaidAccounts.availableBalance,
      creditLimit: plaidAccounts.creditLimit,
      institutionName: plaidItems.institutionName,
    })
    .from(plaidAccounts)
    .innerJoin(plaidItems, eq(plaidAccounts.plaidItemId, plaidItems.id))
    .where(eq(plaidItems.userId, userId));

  // Estimate monthly income from deposit transactions in last 90 days
  const incomeResult = await db
    .select({
      totalIncome: sql<number>`COALESCE(SUM(ABS(${plaidTransactions.amount})), 0)`,
    })
    .from(plaidTransactions)
    .innerJoin(
      plaidAccounts,
      eq(plaidTransactions.plaidAccountId, plaidAccounts.id)
    )
    .innerJoin(plaidItems, eq(plaidAccounts.plaidItemId, plaidItems.id))
    .where(
      and(
        eq(plaidItems.userId, userId),
        sql`${plaidTransactions.amount} < 0`, // Negative amounts are credits/income in Plaid
        sql`${plaidTransactions.date} >= (CURRENT_DATE - INTERVAL '90 days')::text`
      )
    );

  const totalIncome90Days = Number(incomeResult[0]?.totalIncome ?? 0);
  const estimatedMonthlyIncome = Math.round(totalIncome90Days / 3);

  // Calculate total balances and debts
  const totalSavings = accounts
    .filter((a) => a.type === "depository")
    .reduce((sum, a) => sum + (a.currentBalance ?? 0), 0);

  const totalDebt = accounts
    .filter((a) => a.type === "credit" || a.type === "loan")
    .reduce((sum, a) => sum + Math.abs(a.currentBalance ?? 0), 0);

  return {
    accounts,
    estimatedMonthlyIncome,
    totalSavings,
    totalDebt,
  };
}

/**
 * Returns a Set of step indexes that have data saved.
 */
export function getCompletedSteps(
  stepData: Record<string, unknown>,
  steps: StepDefinition[]
): Set<number> {
  const completed = new Set<number>();
  steps.forEach((step, index) => {
    if (stepData[step.id] != null) {
      completed.add(index);
    }
  });
  return completed;
}
