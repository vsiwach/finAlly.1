import { eq, and } from "drizzle-orm";
import { plaidClient } from "./plaid-client";
import { decrypt } from "@/shared/lib/encryption";
import { db } from "@/shared/db";
import { plaidItems } from "@/shared/db/schema/plaid";

/**
 * Disconnect a Plaid item: verify ownership, call itemRemove, cascade delete.
 * Throws if item not found or not owned by user.
 */
export async function disconnectItem(
  itemId: string,
  userId: string
): Promise<{ success: true }> {
  // Verify item belongs to user (authorization check)
  const [item] = await db
    .select()
    .from(plaidItems)
    .where(and(eq(plaidItems.id, itemId), eq(plaidItems.userId, userId)));

  if (!item) {
    throw new Error("Item not found");
  }

  // Decrypt access token for Plaid API call
  const accessToken = decrypt(item.accessToken);

  // Remove item from Plaid
  await plaidClient.itemRemove({ access_token: accessToken });

  // Delete from DB (CASCADE handles accounts + transactions)
  await db.delete(plaidItems).where(eq(plaidItems.id, itemId));

  return { success: true };
}
