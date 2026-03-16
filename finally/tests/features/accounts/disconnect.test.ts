import { describe, it, expect, vi, beforeEach } from "vitest";

const {
  mockItemRemove,
  mockDelete,
  mockDeleteWhere,
  mockSelect,
  mockSelectFrom,
  mockSelectWhere,
} = vi.hoisted(() => ({
  mockItemRemove: vi.fn(),
  mockDelete: vi.fn().mockReturnThis(),
  mockDeleteWhere: vi.fn().mockResolvedValue([]),
  mockSelect: vi.fn().mockReturnThis(),
  mockSelectFrom: vi.fn().mockReturnThis(),
  mockSelectWhere: vi.fn(),
}));

vi.mock("@/features/accounts/lib/plaid-client", () => ({
  plaidClient: {
    itemRemove: mockItemRemove,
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
    delete: mockDelete,
  },
}));

vi.mock("@/shared/db/schema/plaid", () => ({
  plaidItems: {
    id: "plaidItems.id",
    userId: "plaidItems.userId",
  },
}));

vi.mock("drizzle-orm", () => ({
  eq: vi.fn((...args: unknown[]) => ({ eq: args })),
  and: vi.fn((...args: unknown[]) => ({ and: args })),
}));

import { disconnectItem } from "@/features/accounts/lib/plaid-disconnect";

describe("disconnectItem", () => {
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
    mockItemRemove.mockResolvedValue({ data: {} });
    mockDeleteWhere.mockResolvedValue([]);
    mockDelete.mockReturnValue({ where: mockDeleteWhere });
  });

  it("calls plaidClient.itemRemove with decrypted access token and deletes the item", async () => {
    const result = await disconnectItem("item-1", "user-1");

    expect(result).toEqual({ success: true });
    expect(mockItemRemove).toHaveBeenCalledWith({
      access_token: "decrypted:encrypted-token",
    });
    expect(mockDelete).toHaveBeenCalled();
  });

  it("throws if item does not belong to user", async () => {
    mockSelectWhere.mockResolvedValue([]);

    await expect(disconnectItem("item-1", "wrong-user")).rejects.toThrow(
      "Item not found"
    );
    expect(mockItemRemove).not.toHaveBeenCalled();
  });

  it("throws if item does not exist", async () => {
    mockSelectWhere.mockResolvedValue([]);

    await expect(
      disconnectItem("nonexistent", "user-1")
    ).rejects.toThrow("Item not found");
  });
});
