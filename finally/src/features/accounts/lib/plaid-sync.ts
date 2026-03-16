import { db } from "@/shared/db";
import {
  plaidItems,
  plaidAccounts,
  plaidTransactions,
} from "@/shared/db/schema/plaid";
import { plaidClient } from "@/features/accounts/lib/plaid-client";
import { decrypt } from "@/shared/lib/encryption";
import { eq, and, ne, inArray, sql } from "drizzle-orm";

/**
 * Sync transactions for a Plaid item using cursor-based /transactions/sync.
 * Decrypts access token, loops through pages, upserts/deletes transactions,
 * and updates cursor ONLY after successful persist per page.
 *
 * Sync lock prevents concurrent syncs on the same item.
 */
export async function syncTransactions(
  encryptedAccessToken: string,
  plaidItemId: string
): Promise<void> {
  // Look up item
  const [item] = await db
    .select()
    .from(plaidItems)
    .where(eq(plaidItems.plaidItemId, plaidItemId));

  if (!item) {
    throw new Error(`Plaid item not found: ${plaidItemId}`);
  }

  // Sync lock: if already syncing, skip to prevent concurrent syncs
  if (item.status === "syncing") {
    return;
  }

  // Set status to 'syncing'
  await db
    .update(plaidItems)
    .set({ status: "syncing" })
    .where(eq(plaidItems.id, item.id));

  const accessToken = decrypt(encryptedAccessToken);
  let cursor = item.syncCursor || undefined;

  try {
    let hasMore = true;

    while (hasMore) {
      const response = await plaidClient.transactionsSync({
        access_token: accessToken,
        cursor,
        count: 500,
      });

      const { added, modified, removed, has_more, next_cursor } =
        response.data;

      // Upsert added + modified transactions
      const toUpsert = [...added, ...modified];
      if (toUpsert.length > 0) {
        // Resolve account FKs: get all accounts for this item
        const accounts = await db
          .select()
          .from(plaidAccounts)
          .where(eq(plaidAccounts.plaidItemId, item.id));

        const accountMap = new Map(
          accounts.map((a: any) => [a.plaidAccountId, a.id])
        );

        const mappedTransactions = toUpsert.map((txn) => ({
          plaidAccountId: accountMap.get(txn.account_id) || txn.account_id,
          plaidTransactionId: txn.transaction_id,
          amount: txn.amount,
          date: txn.date,
          name: txn.name || null,
          merchantName: txn.merchant_name || null,
          categoryPrimary:
            (txn as any).personal_finance_category?.primary || null,
          categoryDetailed:
            (txn as any).personal_finance_category?.detailed || null,
          pending: txn.pending ? 1 : 0,
          paymentChannel: (txn as any).payment_channel || null,
          authorizedDate: txn.authorized_date || null,
          logoUrl: (txn as any).logo_url || null,
        }));

        await db
          .insert(plaidTransactions)
          .values(mappedTransactions)
          .onConflictDoUpdate({
            target: plaidTransactions.plaidTransactionId,
            set: {
              amount: sql`excluded.amount`,
              date: sql`excluded.date`,
              name: sql`excluded.name`,
              merchantName: sql`excluded.merchant_name`,
              categoryPrimary: sql`excluded.category_primary`,
              categoryDetailed: sql`excluded.category_detailed`,
              pending: sql`excluded.pending`,
              paymentChannel: sql`excluded.payment_channel`,
              authorizedDate: sql`excluded.authorized_date`,
              logoUrl: sql`excluded.logo_url`,
            },
          });
      }

      // Delete removed transactions
      if (removed.length > 0) {
        const removedIds = removed.map((r) => r.transaction_id);
        await db
          .delete(plaidTransactions)
          .where(inArray(plaidTransactions.plaidTransactionId, removedIds));
      }

      // Update cursor AFTER successful persist (critical ordering)
      cursor = next_cursor;
      await db
        .update(plaidItems)
        .set({
          syncCursor: next_cursor,
          lastSyncedAt: new Date(),
        })
        .where(eq(plaidItems.id, item.id));

      hasMore = has_more;
    }

    // Release sync lock, set status back to active
    await db
      .update(plaidItems)
      .set({ status: "active" })
      .where(eq(plaidItems.id, item.id));
  } catch (error: any) {
    // On ITEM_LOGIN_REQUIRED error, mark item accordingly
    const statusToSet =
      error?.response?.data?.error_code === "ITEM_LOGIN_REQUIRED"
        ? "login_required"
        : "active";

    await db
      .update(plaidItems)
      .set({ status: statusToSet })
      .where(eq(plaidItems.id, item.id));

    throw error;
  }
}
