import { eq, and } from "drizzle-orm";
import { CountryCode } from "plaid";
import { plaidClient } from "./plaid-client";
import { decrypt } from "@/shared/lib/encryption";
import { db } from "@/shared/db";
import { plaidItems } from "@/shared/db/schema/plaid";

/**
 * Create an update-mode link token for re-authenticating a Plaid item.
 * Update mode: pass access_token, do NOT pass products array (per Plaid docs).
 * Throws if item not found or not owned by user.
 */
export async function createUpdateLinkToken(
  itemId: string,
  userId: string
): Promise<string> {
  // Verify item belongs to user
  const [item] = await db
    .select()
    .from(plaidItems)
    .where(and(eq(plaidItems.id, itemId), eq(plaidItems.userId, userId)));

  if (!item) {
    throw new Error("Item not found");
  }

  const accessToken = decrypt(item.accessToken);

  // Update mode: access_token present, NO products array
  const response = await plaidClient.linkTokenCreate({
    user: { client_user_id: userId },
    client_name: "FinAlly",
    country_codes: [CountryCode.Us],
    language: "en",
    access_token: accessToken,
  });

  return response.data.link_token;
}

/**
 * Get all Plaid items that need re-authentication (status = login_required).
 */
export async function getItemsNeedingReauth(userId: string) {
  const items = await db
    .select()
    .from(plaidItems)
    .where(
      and(eq(plaidItems.userId, userId), eq(plaidItems.status, "login_required"))
    );

  return items;
}
