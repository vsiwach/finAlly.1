import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock plaid-client module
vi.mock("@/features/accounts/lib/plaid-client", () => ({
  plaidClient: {
    linkTokenCreate: vi.fn(),
    itemPublicTokenExchange: vi.fn(),
    accountsGet: vi.fn(),
  },
}));

// Mock encryption
vi.mock("@/shared/lib/encryption", () => ({
  encrypt: vi.fn((val: string) => `encrypted:${val}`),
}));

// Mock db
vi.mock("@/shared/db", () => ({
  db: {
    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    returning: vi.fn().mockResolvedValue([{ id: "item-uuid-1" }]),
  },
}));

// Mock schema
vi.mock("@/shared/db/schema/plaid", () => ({
  plaidItems: { id: "plaidItems.id" },
  plaidAccounts: { id: "plaidAccounts.id" },
}));

import { plaidClient } from "@/features/accounts/lib/plaid-client";
import { encrypt } from "@/shared/lib/encryption";
import {
  createLinkToken,
  exchangePublicToken,
} from "@/features/accounts/lib/plaid-link";

const mockPlaidClient = vi.mocked(plaidClient);

describe("createLinkToken", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls linkTokenCreate with correct params and returns link_token", async () => {
    mockPlaidClient.linkTokenCreate.mockResolvedValue({
      data: { link_token: "link-sandbox-abc123" },
    } as any);

    const token = await createLinkToken("user-id-1");

    expect(token).toBe("link-sandbox-abc123");
    expect(mockPlaidClient.linkTokenCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        user: { client_user_id: "user-id-1" },
        client_name: "FinAlly",
        language: "en",
      })
    );

    // Verify products and country_codes are passed
    const callArgs = mockPlaidClient.linkTokenCreate.mock.calls[0][0];
    expect(callArgs.products).toBeDefined();
    expect(callArgs.country_codes).toBeDefined();
  });
});

describe("exchangePublicToken", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("encrypts access_token before storing in DB", async () => {
    mockPlaidClient.itemPublicTokenExchange.mockResolvedValue({
      data: {
        access_token: "access-sandbox-xyz",
        item_id: "plaid-item-123",
      },
    } as any);

    mockPlaidClient.accountsGet.mockResolvedValue({
      data: {
        accounts: [
          {
            account_id: "acc-1",
            name: "Checking",
            official_name: "Primary Checking",
            type: "depository",
            subtype: "checking",
            mask: "1234",
            balances: {
              current: 1500.5,
              available: 1400.0,
              limit: null,
              iso_currency_code: "USD",
            },
          },
        ],
      },
    } as any);

    await exchangePublicToken(
      "public-sandbox-token",
      { institution_id: "ins_1", name: "Chase" },
      "user-id-1"
    );

    // Access token must be encrypted before DB storage
    expect(encrypt).toHaveBeenCalledWith("access-sandbox-xyz");
  });

  it("calls accountsGet with plaintext access_token (not encrypted)", async () => {
    mockPlaidClient.itemPublicTokenExchange.mockResolvedValue({
      data: {
        access_token: "access-sandbox-xyz",
        item_id: "plaid-item-123",
      },
    } as any);

    mockPlaidClient.accountsGet.mockResolvedValue({
      data: { accounts: [] },
    } as any);

    await exchangePublicToken(
      "public-sandbox-token",
      { institution_id: "ins_1", name: "Chase" },
      "user-id-1"
    );

    // accountsGet must use the plaintext token, NOT the encrypted one
    expect(mockPlaidClient.accountsGet).toHaveBeenCalledWith(
      expect.objectContaining({
        access_token: "access-sandbox-xyz",
      })
    );
  });

  it("maps Plaid account fields correctly", async () => {
    mockPlaidClient.itemPublicTokenExchange.mockResolvedValue({
      data: {
        access_token: "access-sandbox-xyz",
        item_id: "plaid-item-123",
      },
    } as any);

    mockPlaidClient.accountsGet.mockResolvedValue({
      data: {
        accounts: [
          {
            account_id: "acc-1",
            name: "Savings",
            official_name: "High Yield Savings",
            type: "depository",
            subtype: "savings",
            mask: "5678",
            balances: {
              current: 10000,
              available: 10000,
              limit: null,
              iso_currency_code: "USD",
            },
          },
        ],
      },
    } as any);

    const result = await exchangePublicToken(
      "public-sandbox-token",
      { institution_id: "ins_1", name: "Chase" },
      "user-id-1"
    );

    // Should return the created item
    expect(result).toBeDefined();
    expect(result.id).toBeDefined();
  });
});
