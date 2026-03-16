import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  mockLinkTokenCreate,
  mockSelect,
  mockSelectFrom,
  mockSelectWhere,
} = vi.hoisted(() => ({
  mockLinkTokenCreate: vi.fn(),
  mockSelect: vi.fn().mockReturnThis(),
  mockSelectFrom: vi.fn().mockReturnThis(),
  mockSelectWhere: vi.fn(),
}));

vi.mock("@/features/accounts/lib/plaid-client", () => ({
  plaidClient: {
    linkTokenCreate: mockLinkTokenCreate,
  },
}));

vi.mock("@/shared/lib/encryption", () => ({
  decrypt: vi.fn((val: string) => `decrypted:${val}`),
}));

vi.mock("@/shared/db", () => ({
  db: {
    select: mockSelect,
    from: mockSelectFrom,
    where: mockSelectWhere,
  },
}));

vi.mock("@/shared/db/schema/plaid", () => ({
  plaidItems: {
    id: "plaidItems.id",
    userId: "plaidItems.userId",
    status: "plaidItems.status",
  },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((...args: unknown[]) => ({ eq: args })),
  and: vi.fn((...args: unknown[]) => ({ and: args })),
}));

import {
  createUpdateLinkToken,
  getItemsNeedingReauth,
} from "@/features/accounts/lib/plaid-reauth";

describe("createUpdateLinkToken", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Default: item found
    mockSelectWhere.mockResolvedValue([
      {
        id: "item-1",
        userId: "user-1",
        accessToken: "encrypted-token",
        plaidItemId: "plaid-item-1",
      },
    ]);
    mockLinkTokenCreate.mockResolvedValue({
      data: { link_token: "link-sandbox-update-123" },
    });
  });

  it("returns a link token created in update mode (no products array)", async () => {
    const token = await createUpdateLinkToken("item-1", "user-1");

    expect(token).toBe("link-sandbox-update-123");

    const callArgs = mockLinkTokenCreate.mock.calls[0][0];
    expect(callArgs.access_token).toBe("decrypted:encrypted-token");
    expect(callArgs.products).toBeUndefined();
    expect(callArgs.client_name).toBe("FinAlly");
  });

  it("throws if item not found or not owned by user", async () => {
    mockSelectWhere.mockResolvedValue([]);

    await expect(
      createUpdateLinkToken("item-1", "wrong-user")
    ).rejects.toThrow("Item not found");
    expect(mockLinkTokenCreate).not.toHaveBeenCalled();
  });
});

describe("getItemsNeedingReauth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns items with login_required status", async () => {
    const reauthItems = [
      {
        id: "item-2",
        userId: "user-1",
        status: "login_required",
        institutionName: "Chase",
      },
    ];
    mockSelectWhere.mockResolvedValue(reauthItems);

    const result = await getItemsNeedingReauth("user-1");

    expect(result).toEqual(reauthItems);
  });

  it("returns empty array when no items need reauth", async () => {
    mockSelectWhere.mockResolvedValue([]);

    const result = await getItemsNeedingReauth("user-1");

    expect(result).toEqual([]);
  });
});
