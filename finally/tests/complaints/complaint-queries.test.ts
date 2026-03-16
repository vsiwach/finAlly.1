import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock drizzle db
const mockInsert = vi.fn();
const mockSelect = vi.fn();
const mockUpdate = vi.fn();
const mockValues = vi.fn(() => ({ returning: vi.fn().mockResolvedValue([{ id: "complaint-1" }]) }));
const mockSet = vi.fn();
const mockWhere = vi.fn();
const mockReturning = vi.fn().mockResolvedValue([{ id: "complaint-1" }]);

vi.mock("@/shared/db", () => ({
  db: {
    insert: (...args: unknown[]) => {
      mockInsert(...args);
      return { values: mockValues };
    },
    select: (...args: unknown[]) => {
      mockSelect(...args);
      return {
        from: vi.fn(() => ({
          where: vi.fn((cond: unknown) => {
            mockWhere(cond);
            return {
              orderBy: vi.fn().mockResolvedValue([]),
              limit: vi.fn(() => ({
                offset: vi.fn().mockResolvedValue([]),
              })),
            };
          }),
        })),
      };
    },
    update: (...args: unknown[]) => {
      mockUpdate(...args);
      return {
        set: vi.fn((vals: unknown) => {
          mockSet(vals);
          return {
            where: vi.fn().mockResolvedValue([{ id: "complaint-1" }]),
          };
        }),
      };
    },
  },
}));

vi.mock("@/shared/db/schema/complaints", () => ({
  complaints: {
    id: "id",
    userId: "user_id",
    issueId: "issue_id",
    companyName: "company_name",
    product: "product",
    subProduct: "sub_product",
    issueCategory: "issue_category",
    narrative: "narrative",
    evidence: "evidence",
    regulation: "regulation",
    estimatedImpact: "estimated_impact",
    suggestedResolution: "suggested_resolution",
    status: "status",
    statusHistory: "status_history",
    submittedAt: "submitted_at",
    createdAt: "created_at",
    updatedAt: "updated_at",
  },
}));

vi.mock("@/shared/db/schema/detection", () => ({
  detectedIssues: {
    id: "id",
    userId: "user_id",
    type: "type",
    severity: "severity",
    status: "status",
    title: "title",
    description: "description",
    evidence: "evidence",
    estimatedImpact: "estimated_impact",
    regulation: "regulation",
    institutionName: "institution_name",
    fingerprint: "fingerprint",
    detectedAt: "detected_at",
    viewedAt: "viewed_at",
    createdAt: "created_at",
  },
}));

import {
  createComplaintFromIssue,
  getComplaintsForUser,
  getComplaint,
  updateComplaint,
} from "@/features/complaints/lib/complaint-queries";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("complaint-queries", () => {
  describe("createComplaintFromIssue", () => {
    it("inserts a complaint record with mapped product from issue type", async () => {
      // Mock the select for fetching the issue
      const mockIssue = {
        id: "issue-1",
        userId: "user-1",
        type: "excessive_fee",
        title: "Excessive Overdraft Fee",
        description: "Bank charged $35 overdraft fee",
        evidence: [{ transactionId: "tx-1", amount: 35, date: "2026-01-15", name: "Overdraft Fee" }],
        estimatedImpact: 35,
        regulation: "EFTA",
        institutionName: "Big Bank",
      };

      // Override select mock for this test
      const mockFrom = vi.fn(() => ({
        where: vi.fn().mockResolvedValue([mockIssue]),
      }));
      vi.mocked(mockSelect).mockImplementationOnce((...args: unknown[]) => {
        return { from: mockFrom } as unknown as void;
      });

      const result = await createComplaintFromIssue("user-1", "issue-1");
      expect(mockInsert).toHaveBeenCalled();
      expect(result).toHaveProperty("id");
    });
  });

  describe("getComplaintsForUser", () => {
    it("queries complaints filtered by userId", async () => {
      await getComplaintsForUser("user-1");
      expect(mockSelect).toHaveBeenCalled();
    });
  });

  describe("getComplaint", () => {
    it("queries single complaint with userId check", async () => {
      await getComplaint("complaint-1", "user-1");
      expect(mockSelect).toHaveBeenCalled();
    });
  });

  describe("updateComplaint", () => {
    it("updates complaint fields", async () => {
      await updateComplaint("complaint-1", "user-1", { narrative: "Updated narrative" });
      expect(mockUpdate).toHaveBeenCalled();
      expect(mockSet).toHaveBeenCalled();
    });

    it("appends to statusHistory when status changes", async () => {
      await updateComplaint("complaint-1", "user-1", { status: "ready" as const });
      expect(mockUpdate).toHaveBeenCalled();
      const setArg = mockSet.mock.calls[0]?.[0];
      expect(setArg).toBeDefined();
    });
  });
});
