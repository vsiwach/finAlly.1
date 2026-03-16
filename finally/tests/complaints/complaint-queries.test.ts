import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock drizzle db
const mockInsert = vi.fn();
const mockUpdate = vi.fn();
const mockValues = vi.fn(() => ({ returning: vi.fn().mockResolvedValue([{ id: "complaint-1" }]) }));
const mockSet = vi.fn();
const mockWhere = vi.fn();

// selectResults controls what db.select().from().where() returns
let selectResults: unknown[] = [];

vi.mock("@/shared/db", () => ({
  db: {
    insert: (...args: unknown[]) => {
      mockInsert(...args);
      return { values: mockValues };
    },
    select: () => ({
      from: () => ({
        where: (...args: unknown[]) => {
          mockWhere(...args);
          const result = selectResults;
          // Return a thenable that also has orderBy for chaining
          const promise = Promise.resolve(result);
          return Object.assign(promise, {
            orderBy: vi.fn().mockResolvedValue(result),
          });
        },
      }),
    }),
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
  selectResults = [];
});

describe("complaint-queries", () => {
  describe("createComplaintFromIssue", () => {
    it("inserts a complaint record with mapped product from issue type", async () => {
      selectResults = [{
        id: "issue-1",
        userId: "user-1",
        type: "excessive_fee",
        title: "Excessive Overdraft Fee",
        description: "Bank charged $35 overdraft fee",
        evidence: [{ transactionId: "tx-1", amount: 35, date: "2026-01-15", name: "Overdraft Fee" }],
        estimatedImpact: 35,
        regulation: "EFTA",
        institutionName: "Big Bank",
      }];

      const result = await createComplaintFromIssue("user-1", "issue-1");
      expect(mockInsert).toHaveBeenCalled();
      expect(result).toHaveProperty("id");
    });
  });

  describe("getComplaintsForUser", () => {
    it("queries complaints filtered by userId", async () => {
      const result = await getComplaintsForUser("user-1");
      expect(mockWhere).toHaveBeenCalled();
      expect(result).toEqual([]);
    });
  });

  describe("getComplaint", () => {
    it("queries single complaint with userId check", async () => {
      const result = await getComplaint("complaint-1", "user-1");
      expect(mockWhere).toHaveBeenCalled();
      expect(result).toBeNull();
    });
  });

  describe("updateComplaint", () => {
    it("updates complaint fields", async () => {
      await updateComplaint("complaint-1", "user-1", { narrative: "Updated narrative" });
      expect(mockUpdate).toHaveBeenCalled();
      expect(mockSet).toHaveBeenCalled();
    });

    it("appends to statusHistory when status changes", async () => {
      // getComplaint is called internally to fetch current statusHistory
      selectResults = [{
        id: "complaint-1",
        userId: "user-1",
        statusHistory: [{ status: "drafting", date: "2026-01-01T00:00:00Z" }],
      }];

      await updateComplaint("complaint-1", "user-1", { status: "ready" as const });
      expect(mockUpdate).toHaveBeenCalled();
      const setArg = mockSet.mock.calls[0]?.[0];
      expect(setArg).toBeDefined();
      expect(setArg.statusHistory).toHaveLength(2);
      expect(setArg.statusHistory[1].status).toBe("ready");
    });
  });
});
