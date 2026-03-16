import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock db with query support
const mockQuery = {
  plaidItems: {
    findMany: vi.fn(),
  },
};

vi.mock("@/shared/db", () => ({
  db: {
    query: mockQuery,
  },
}));

// Mock schema
vi.mock("@/shared/db/schema/plaid", () => ({
  plaidItems: { id: "plaidItems.id" },
  plaidAccounts: { id: "plaidAccounts.id" },
}));

import { getAccountsGroupedByInstitution } from "@/features/accounts/lib/plaid-link";

describe("getAccountsGroupedByInstitution", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns accounts grouped by institution", async () => {
    mockQuery.plaidItems.findMany.mockResolvedValue([
      {
        id: "item-1",
        institutionName: "Chase",
        institutionId: "ins_1",
        status: "active",
        accounts: [
          {
            id: "acc-1",
            name: "Checking",
            type: "depository",
            subtype: "checking",
            currentBalance: 1500,
            availableBalance: 1400,
          },
          {
            id: "acc-2",
            name: "Savings",
            type: "depository",
            subtype: "savings",
            currentBalance: 5000,
            availableBalance: 5000,
          },
        ],
      },
      {
        id: "item-2",
        institutionName: "Bank of America",
        institutionId: "ins_2",
        status: "active",
        accounts: [
          {
            id: "acc-3",
            name: "Credit Card",
            type: "credit",
            subtype: "credit card",
            currentBalance: -250,
            availableBalance: null,
          },
        ],
      },
    ]);

    const result = await getAccountsGroupedByInstitution("user-id-1");

    expect(result).toHaveLength(2);
    expect(result[0].institutionName).toBe("Chase");
    expect(result[0].accounts).toHaveLength(2);
    expect(result[1].institutionName).toBe("Bank of America");
    expect(result[1].accounts).toHaveLength(1);
  });

  it("returns empty array when no accounts connected", async () => {
    mockQuery.plaidItems.findMany.mockResolvedValue([]);

    const result = await getAccountsGroupedByInstitution("user-no-accounts");

    expect(result).toEqual([]);
  });
});
