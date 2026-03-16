import { eq, and, gte, lte, like, or, sql, desc } from "drizzle-orm";
import { db } from "@/shared/db";
import {
  plaidItems,
  plaidAccounts,
  plaidTransactions,
} from "@/shared/db/schema/plaid";

export interface TransactionQueryOptions {
  search?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}

export interface TransactionRow {
  id: string;
  plaidAccountId: string;
  plaidTransactionId: string;
  amount: number;
  date: string;
  name: string | null;
  merchantName: string | null;
  categoryPrimary: string | null;
  categoryDetailed: string | null;
  pending: number | null;
  paymentChannel: string | null;
  logoUrl: string | null;
}

/**
 * Get transactions for a user with optional filtering and pagination.
 * Joins through plaidAccounts -> plaidItems to verify user ownership.
 */
export async function getTransactions(
  userId: string,
  options: TransactionQueryOptions = {}
): Promise<{ transactions: TransactionRow[]; total: number }> {
  const { search, category, startDate, endDate, limit = 50, offset = 0 } = options;

  // Get all account IDs for this user
  const items = await db.query.plaidItems.findMany({
    where: eq(plaidItems.userId, userId),
    with: { accounts: true },
  });

  const accountIds = items.flatMap((item) =>
    item.accounts.map((acct) => acct.id)
  );

  if (accountIds.length === 0) {
    return { transactions: [], total: 0 };
  }

  // Build conditions
  const conditions = [
    sql`${plaidTransactions.plaidAccountId} in (${sql.join(
      accountIds.map((id) => sql`${id}`),
      sql`, `
    )})`,
  ];

  if (search) {
    conditions.push(
      or(
        like(plaidTransactions.name, `%${search}%`),
        like(plaidTransactions.merchantName, `%${search}%`)
      )!
    );
  }

  if (category) {
    conditions.push(eq(plaidTransactions.categoryPrimary, category));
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
    .select({ count: sql<number>`count(*)` })
    .from(plaidTransactions)
    .where(whereClause);

  const total = countResult?.count ?? 0;

  // Get paginated results
  const transactions = await db
    .select()
    .from(plaidTransactions)
    .where(whereClause)
    .orderBy(desc(plaidTransactions.date))
    .limit(limit)
    .offset(offset);

  return { transactions: transactions as TransactionRow[], total };
}

/**
 * Get distinct transaction categories for a user (for filter dropdown).
 */
export async function getTransactionCategories(
  userId: string
): Promise<string[]> {
  const items = await db.query.plaidItems.findMany({
    where: eq(plaidItems.userId, userId),
    with: { accounts: true },
  });

  const accountIds = items.flatMap((item) =>
    item.accounts.map((acct) => acct.id)
  );

  if (accountIds.length === 0) {
    return [];
  }

  const results = await db
    .selectDistinct({ category: plaidTransactions.categoryPrimary })
    .from(plaidTransactions)
    .where(
      sql`${plaidTransactions.plaidAccountId} in (${sql.join(
        accountIds.map((id) => sql`${id}`),
        sql`, `
      )})`
    )
    .orderBy(plaidTransactions.categoryPrimary);

  return results
    .map((r) => r.category)
    .filter((c): c is string => c !== null);
}
