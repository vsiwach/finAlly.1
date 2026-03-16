import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock drizzle db before imports
const mockInsert = vi.fn();
const mockSelect = vi.fn();
const mockUpdate = vi.fn();
const mockOnConflictDoNothing = vi.fn().mockResolvedValue([]);
const mockValues = vi.fn(() => ({ onConflictDoNothing: mockOnConflictDoNothing }));
const mockWhere = vi.fn();
const mockOrderBy = vi.fn();
const mockLimit = vi.fn();
const mockOffset = vi.fn();
const mockSet = vi.fn();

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
              orderBy: vi.fn(() => ({
                limit: vi.fn(() => ({
                  offset: vi.fn().mockResolvedValue([]),
                })),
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
            where: vi.fn().mockResolvedValue([{ id: "issue-1" }]),
          };
        }),
      };
    },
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
  persistNewIssues,
  updateIssueStatus,
  generateFingerprint,
} from "@/features/detection/lib/detection-queries";
import type { DetectedIssue } from "@/features/detection/lib/types";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("detection-queries", () => {
  describe("generateFingerprint", () => {
    it("produces consistent hash for same type + evidence IDs", () => {
      const fp1 = generateFingerprint("excessive_fee", ["tx-1", "tx-2"]);
      const fp2 = generateFingerprint("excessive_fee", ["tx-2", "tx-1"]);
      expect(fp1).toBe(fp2); // sorted
    });

    it("produces different hash for different types", () => {
      const fp1 = generateFingerprint("excessive_fee", ["tx-1"]);
      const fp2 = generateFingerprint("suspicious_pattern", ["tx-1"]);
      expect(fp1).not.toBe(fp2);
    });
  });

  describe("persistNewIssues", () => {
    it("calls insert with mapped issue data", async () => {
      const issues: DetectedIssue[] = [
        {
          type: "excessive_fee",
          severity: "high",
          title: "Test",
          description: "Test issue",
          evidence: [{ transactionId: "tx-1", amount: 50, date: "2026-02-15", name: "Fee" }],
          estimatedImpact: 50,
          institutionName: "Big Bank",
          detectedAt: new Date(),
        },
      ];

      await persistNewIssues("user-1", issues);
      expect(mockInsert).toHaveBeenCalled();
      expect(mockValues).toHaveBeenCalled();
    });

    it("uses onConflictDoNothing for deduplication", async () => {
      const issues: DetectedIssue[] = [
        {
          type: "excessive_fee",
          severity: "high",
          title: "Test",
          description: "Test issue",
          evidence: [{ transactionId: "tx-1", amount: 50, date: "2026-02-15", name: "Fee" }],
          estimatedImpact: 50,
          institutionName: "Big Bank",
          detectedAt: new Date(),
        },
      ];

      await persistNewIssues("user-1", issues);
      expect(mockOnConflictDoNothing).toHaveBeenCalled();
    });
  });

  describe("updateIssueStatus", () => {
    it("calls update with status", async () => {
      await updateIssueStatus("issue-1", "user-1", "viewed");
      expect(mockUpdate).toHaveBeenCalled();
    });
  });
});
