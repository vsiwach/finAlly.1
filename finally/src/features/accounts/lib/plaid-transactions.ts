import { db } from "@/shared/db";
import {
  plaidItems,
  plaidAccounts,
  plaidTransactions,
} from "@/shared/db/schema/plaid";
import { eq, and, gte, lte, ilike, or, sql, count } from "drizzle-orm";

/**
 * A transaction row with display-relevant fields including
 * denormalized account and institution names.
 */
export interface TransactionRow {
  id: string;
  amount: number;
  date: string;
  name: string | null;
  merchantName: string | null;
  categoryPrimary: string | null;
  categoryDetailed: string | null;
  pending: number | null;
  paymentChannel: string | null;
  authorizedDate: string | null;
  logoUrl: string | null;
  accountName: string;
  institutionName: string | null;
}

export interface GetTransactionsOptions {
  search?: string;
  category?: string;
  accountId?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}

/**
 * Get transactions for a user with optional search, filtering, and pagination.
 *
 * Joins plaidTransactions -> plaidAccounts -> plaidItems to filter by userId
 * and denormalize account/institution names.
 */
export async function getTransactions(
  userId: string,
  options: GetTransactionsOptions = {}
): Promise<{ transactions: TransactionRow[]; total: number }> {
  const {
    search,
    category,
    accountId,
    startDate,
    endDate,
    limit = 50,
    offset = 0,
  } = options;

  // Build WHERE conditions
  const conditions = [eq(plaidItems.userId, userId)];

  if (search) {
    conditions.push(
      or(
        ilike(plaidTransactions.name, `%${search}%`),
        ilike(plaidTransactions.merchantName, `%${search}%`)
      )!
    );
  }

  if (category) {
    conditions.push(eq(plaidTransactions.categoryPrimary, category));
  }

  if (accountId) {
    conditions.push(eq(plaidAccounts.id, accountId));
  }

  if (startDate) {
    conditions.push(gte(plaidTransactions.date, startDate));
  }

  if (endDate) {
    conditions.push(lte(plaidTransactions.date, endDate));
  }

  const whereClause = and(...conditions);

  // Get total count
  const [countResult] = await db
    .select({ value: count() })
    .from(plaidTransactions)
    .innerJoin(
      plaidAccounts,
      eq(plaidTransactions.plaidAccountId, plaidAccounts.id)
    )
    .innerJoin(plaidItems, eq(plaidAccounts.plaidItemId, plaidItems.id))
    .where(whereClause);

  const total = countResult?.value ?? 0;

  // Get paginated transactions
  const rows = await db
    .select({
      id: plaidTransactions.id,
      amount: plaidTransactions.amount,
      date: plaidTransactions.date,
      name: plaidTransactions.name,
      merchantName: plaidTransactions.merchantName,
      categoryPrimary: plaidTransactions.categoryPrimary,
      categoryDetailed: plaidTransactions.categoryDetailed,
      pending: plaidTransactions.pending,
      paymentChannel: plaidTransactions.paymentChannel,
      authorizedDate: plaidTransactions.authorizedDate,
      logoUrl: plaidTransactions.logoUrl,
      accountName: plaidAccounts.name,
      institutionName: plaidItems.institutionName,
    })
    .from(plaidTransactions)
    .innerJoin(
      plaidAccounts,
      eq(plaidTransactions.plaidAccountId, plaidAccounts.id)
    )
    .innerJoin(plaidItems, eq(plaidAccounts.plaidItemId, plaidItems.id))
    .where(whereClause)
    .orderBy(sql`${plaidTransactions.date} DESC`)
    .limit(limit)
    .offset(offset);

  return {
    transactions: rows as TransactionRow[],
    total,
  };
}

/**
 * Get distinct transaction categories for a user (for filter dropdown UI).
 */
export async function getTransactionCategories(
  userId: string
): Promise<string[]> {
  const rows = await db
    .selectDistinct({ category: plaidTransactions.categoryPrimary })
    .from(plaidTransactions)
    .innerJoin(
      plaidAccounts,
      eq(plaidTransactions.plaidAccountId, plaidAccounts.id)
    )
    .innerJoin(plaidItems, eq(plaidAccounts.plaidItemId, plaidItems.id))
    .where(eq(plaidItems.userId, userId));

  return rows
    .map((r) => r.category)
    .filter((c): c is string => c !== null)
    .sort();
}
