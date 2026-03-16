import { describe, it, expect, vi, beforeEach } from "vitest";

// Hoisted mocks - use a chainable mock pattern
const mockSelectWhere = vi.hoisted(() => vi.fn());
const mockUpdateWhere = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const mockDeleteWhere = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const mockOnConflictDoUpdate = vi.hoisted(() =>
  vi.fn().mockResolvedValue(undefined)
);

const mockDb = vi.hoisted(() => ({
  select: vi.fn().mockReturnValue({
    from: vi.fn().mockReturnValue({
      where: mockSelectWhere,
    }),
  }),
  update: vi.fn().mockReturnValue({
    set: vi.fn().mockReturnValue({
      where: mockUpdateWhere,
    }),
  }),
  insert: vi.fn().mockReturnValue({
    values: vi.fn().mockReturnValue({
      onConflictDoUpdate: mockOnConflictDoUpdate,
    }),
  }),
  delete: vi.fn().mockReturnValue({
    where: mockDeleteWhere,
  }),
  // Track values calls for assertion
  _lastValues: null as any,
}));

// Intercept values to capture what was passed
const origInsert = mockDb.insert;

const mockPlaidClient = vi.hoisted(() => ({
  transactionsSync: vi.fn(),
}));

const mockDecrypt = vi.hoisted(() =>
  vi.fn((val: string) => `decrypted:${val}`)
);

vi.mock("@/shared/db", () => ({ db: mockDb }));

vi.mock("@/features/accounts/lib/plaid-client", () => ({
  plaidClient: mockPlaidClient,
}));

vi.mock("@/shared/lib/encryption", () => ({
  decrypt: mockDecrypt,
}));

vi.mock("@/shared/db/schema/plaid", () => ({
  plaidItems: {
    id: "plaidItems.id",
    plaidItemId: "plaidItems.plaidItemId",
    syncCursor: "plaidItems.syncCursor",
    status: "plaidItems.status",
    lastSyncedAt: "plaidItems.lastSyncedAt",
  },
  plaidAccounts: {
    id: "plaidAccounts.id",
    plaidAccountId: "plaidAccounts.plaidAccountId",
    plaidItemId: "plaidAccounts.plaidItemId",
  },
  plaidTransactions: {
    id: "plaidTransactions.id",
    plaidTransactionId: "plaidTransactions.plaidTransactionId",
    plaidAccountId: "plaidTransactions.plaidAccountId",
  },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((...args: unknown[]) => ({ type: "eq", args })),
  and: vi.fn((...args: unknown[]) => ({ type: "and", args })),
  ne: vi.fn((...args: unknown[]) => ({ type: "ne", args })),
  inArray: vi.fn((...args: unknown[]) => ({ type: "inArray", args })),
  sql: vi.fn(),
}));

import { syncTransactions } from "@/features/accounts/lib/plaid-sync";

// Helper to capture insert values
let capturedValues: any[] = [];

describe("syncTransactions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedValues = [];

    // Reset chainable mocks
    const mockValues = vi.fn().mockImplementation((vals: any) => {
      capturedValues.push(vals);
      return { onConflictDoUpdate: mockOnConflictDoUpdate };
    });

    mockDb.insert.mockReturnValue({ values: mockValues });
    mockDb.update.mockReturnValue({
      set: vi.fn().mockReturnValue({ where: mockUpdateWhere }),
    });
    mockDb.delete.mockReturnValue({ where: mockDeleteWhere });
  });

  it("decrypts access token before calling Plaid API", async () => {
    // Item lookup
    mockSelectWhere.mockResolvedValueOnce([
      { id: "item-1", syncCursor: null, status: "active" },
    ]);

    mockPlaidClient.transactionsSync.mockResolvedValue({
      data: {
        added: [],
        modified: [],
        removed: [],
        has_more: false,
        next_cursor: "cursor-1",
      },
    });

    await syncTransactions("encrypted-token", "plaid-item-id-1");

    expect(mockDecrypt).toHaveBeenCalledWith("encrypted-token");
    expect(mockPlaidClient.transactionsSync).toHaveBeenCalledWith(
      expect.objectContaining({
        access_token: "decrypted:encrypted-token",
      })
    );
  });

  it("uses existing cursor for incremental sync", async () => {
    mockSelectWhere.mockResolvedValueOnce([
      { id: "item-1", syncCursor: "existing-cursor", status: "active" },
    ]);

    mockPlaidClient.transactionsSync.mockResolvedValue({
      data: {
        added: [],
        modified: [],
        removed: [],
        has_more: false,
        next_cursor: "cursor-2",
      },
    });

    await syncTransactions("encrypted-token", "plaid-item-id-1");

    expect(mockPlaidClient.transactionsSync).toHaveBeenCalledWith(
      expect.objectContaining({
        cursor: "existing-cursor",
      })
    );
  });

  it("maps Plaid transaction fields correctly during upsert", async () => {
    // Item lookup
    mockSelectWhere.mockResolvedValueOnce([
      { id: "item-1", syncCursor: null, status: "active" },
    ]);

    // Account FK resolution
    mockSelectWhere.mockResolvedValueOnce([
      { id: "acc-uuid-1", plaidAccountId: "plaid-acc-1" },
    ]);

    mockPlaidClient.transactionsSync.mockResolvedValue({
      data: {
        added: [
          {
            transaction_id: "txn-1",
            account_id: "plaid-acc-1",
            amount: 42.5,
            date: "2026-03-15",
            name: "Coffee Shop",
            merchant_name: "Starbucks",
            personal_finance_category: {
              primary: "FOOD_AND_DRINK",
              detailed: "FOOD_AND_DRINK_COFFEE",
            },
            pending: false,
            payment_channel: "in store",
            authorized_date: "2026-03-14",
            logo_url: "https://plaid.com/logo.png",
          },
        ],
        modified: [],
        removed: [],
        has_more: false,
        next_cursor: "cursor-1",
      },
    });

    await syncTransactions("encrypted-token", "plaid-item-id-1");

    expect(capturedValues).toHaveLength(1);
    expect(capturedValues[0]).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          plaidTransactionId: "txn-1",
          plaidAccountId: "acc-uuid-1",
          amount: 42.5,
          date: "2026-03-15",
          name: "Coffee Shop",
          merchantName: "Starbucks",
          categoryPrimary: "FOOD_AND_DRINK",
          categoryDetailed: "FOOD_AND_DRINK_COFFEE",
          pending: 0,
          paymentChannel: "in store",
          authorizedDate: "2026-03-14",
          logoUrl: "https://plaid.com/logo.png",
        }),
      ])
    );
  });

  it("prevents concurrent syncs with sync lock", async () => {
    // Item is already syncing
    mockSelectWhere.mockResolvedValueOnce([
      { id: "item-1", syncCursor: null, status: "syncing" },
    ]);

    await syncTransactions("encrypted-token", "plaid-item-id-1");

    // Should NOT call Plaid API
    expect(mockPlaidClient.transactionsSync).not.toHaveBeenCalled();
  });

  it("loops when has_more is true", async () => {
    // Item lookup
    mockSelectWhere.mockResolvedValueOnce([
      { id: "item-1", syncCursor: null, status: "active" },
    ]);

    // Account FK resolution (called for each page)
    mockSelectWhere.mockResolvedValue([
      { id: "acc-uuid-1", plaidAccountId: "plaid-acc-1" },
    ]);

    mockPlaidClient.transactionsSync
      .mockResolvedValueOnce({
        data: {
          added: [
            {
              transaction_id: "txn-1",
              account_id: "plaid-acc-1",
              amount: 10,
              date: "2026-03-15",
              name: "Test 1",
              pending: false,
            },
          ],
          modified: [],
          removed: [],
          has_more: true,
          next_cursor: "cursor-page-1",
        },
      })
      .mockResolvedValueOnce({
        data: {
          added: [
            {
              transaction_id: "txn-2",
              account_id: "plaid-acc-1",
              amount: 20,
              date: "2026-03-14",
              name: "Test 2",
              pending: false,
            },
          ],
          modified: [],
          removed: [],
          has_more: false,
          next_cursor: "cursor-page-2",
        },
      });

    await syncTransactions("encrypted-token", "plaid-item-id-1");

    expect(mockPlaidClient.transactionsSync).toHaveBeenCalledTimes(2);
  });

  it("deletes removed transactions", async () => {
    mockSelectWhere.mockResolvedValueOnce([
      { id: "item-1", syncCursor: "cursor-old", status: "active" },
    ]);

    mockPlaidClient.transactionsSync.mockResolvedValue({
      data: {
        added: [],
        modified: [],
        removed: [
          { transaction_id: "txn-del-1" },
          { transaction_id: "txn-del-2" },
        ],
        has_more: false,
        next_cursor: "cursor-after-delete",
      },
    });

    await syncTransactions("encrypted-token", "plaid-item-id-1");

    expect(mockDb.delete).toHaveBeenCalled();
    expect(mockDeleteWhere).toHaveBeenCalled();
  });
});
