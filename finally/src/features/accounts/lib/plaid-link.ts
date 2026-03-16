import { Products, CountryCode } from "plaid";
import { plaidClient } from "./plaid-client";
import { encrypt } from "@/shared/lib/encryption";
import { db } from "@/shared/db";
import { plaidItems, plaidAccounts } from "@/shared/db/schema/plaid";
import { eq } from "drizzle-orm";

/**
 * Create a Plaid Link token for the given user.
 * The link token is short-lived and used by the client to open Plaid Link.
 */
export async function createLinkToken(userId: string): Promise<string> {
  const response = await plaidClient.linkTokenCreate({
    user: { client_user_id: userId },
    client_name: "FinAlly",
    products: [Products.Transactions],
    country_codes: [CountryCode.Us],
    language: "en",
    webhook: `${process.env.NEXT_PUBLIC_APP_URL}/api/plaid/webhooks`,
  });

  return response.data.link_token;
}

/**
 * Exchange a public token for an access token, encrypt it, and store the item + accounts.
 * Returns the created plaidItem record.
 */
export async function exchangePublicToken(
  publicToken: string,
  institution: { institution_id: string; name: string },
  userId: string
) {
  // Exchange public token for access token
  const exchangeResponse = await plaidClient.itemPublicTokenExchange({
    public_token: publicToken,
  });

  const accessToken = exchangeResponse.data.access_token;
  const plaidItemId = exchangeResponse.data.item_id;

  // Encrypt access token before DB storage (AUTH-05)
  const encryptedToken = encrypt(accessToken);

  // Insert the Plaid item
  const [item] = await db
    .insert(plaidItems)
    .values({
      userId,
      plaidItemId,
      accessToken: encryptedToken,
      institutionId: institution.institution_id,
      institutionName: institution.name,
    })
    .returning();

  // Fetch accounts using the plaintext access token
  const accountsResponse = await plaidClient.accountsGet({
    access_token: accessToken,
  });

  // Map and insert accounts
  const accountRows = accountsResponse.data.accounts.map((account) => ({
    plaidItemId: item.id,
    plaidAccountId: account.account_id,
    name: account.name,
    officialName: account.official_name ?? null,
    type: account.type,
    subtype: account.subtype ?? null,
    mask: account.mask ?? null,
    currentBalance: account.balances.current ?? null,
    availableBalance: account.balances.available ?? null,
    creditLimit: account.balances.limit ?? null,
    isoCurrencyCode: account.balances.iso_currency_code ?? "USD",
  }));

  if (accountRows.length > 0) {
    await db.insert(plaidAccounts).values(accountRows);
  }

  return item;
}

/**
 * Get all accounts for a user, grouped by institution.
 */
export async function getAccountsGroupedByInstitution(userId: string) {
  const items = await db.query.plaidItems.findMany({
    where: eq(plaidItems.userId, userId),
    with: {
      accounts: true,
    },
  });

  return items.map((item) => ({
    itemId: item.id,
    institutionName: item.institutionName,
    institutionId: item.institutionId,
    status: item.status,
    accounts: item.accounts,
  }));
}
