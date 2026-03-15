import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the db module before importing the action
vi.mock("@/shared/db", () => {
  const mockSelect = vi.fn();
  const mockFrom = vi.fn();
  const mockWhere = vi.fn();

  // Chain: db.select().from().where()
  mockWhere.mockResolvedValue([]);
  mockFrom.mockReturnValue({ where: mockWhere });
  mockSelect.mockReturnValue({ from: mockFrom });

  return {
    db: {
      select: mockSelect,
      _mockSelect: mockSelect,
      _mockFrom: mockFrom,
      _mockWhere: mockWhere,
    },
  };
});

import { getBenchmarks } from "@/features/checkup/actions/get-benchmarks";
import { db } from "@/shared/db";

describe("getBenchmarks", () => {
  const mockDb = db as unknown as {
    select: ReturnType<typeof vi.fn>;
    _mockSelect: ReturnType<typeof vi.fn>;
    _mockFrom: ReturnType<typeof vi.fn>;
    _mockWhere: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // Re-setup chain after clear
    mockDb._mockWhere.mockResolvedValue([]);
    mockDb._mockFrom.mockReturnValue({ where: mockDb._mockWhere });
    mockDb._mockSelect.mockReturnValue({ from: mockDb._mockFrom });
  });

  it("returns scoreMean from wellBeingSurvey table for age demographic", async () => {
    mockDb._mockWhere.mockResolvedValue([
      { scoreMean: 54.3, scoreMedian: 55, sampleSize: 1200 },
    ]);

    const result = await getBenchmarks("age", "18-24");
    expect(result).toEqual({
      scoreMean: 54.3,
      scoreMedian: 55,
      sampleSize: 1200,
    });
  });

  it("returns null for non-existent demographic", async () => {
    mockDb._mockWhere.mockResolvedValue([]);

    const result = await getBenchmarks("age", "nonexistent");
    expect(result).toBeNull();
  });

  it("queries by incomeLevel for income demographic type", async () => {
    mockDb._mockWhere.mockResolvedValue([
      { scoreMean: 60.1, scoreMedian: 61, sampleSize: 800 },
    ]);

    const result = await getBenchmarks("income", "50k-75k");
    expect(result).toEqual({
      scoreMean: 60.1,
      scoreMedian: 61,
      sampleSize: 800,
    });
  });

  it("queries by educationLevel for education demographic type", async () => {
    mockDb._mockWhere.mockResolvedValue([
      { scoreMean: 58.0, scoreMedian: 57, sampleSize: 950 },
    ]);

    const result = await getBenchmarks("education", "bachelors");
    expect(result).toEqual({
      scoreMean: 58.0,
      scoreMedian: 57,
      sampleSize: 950,
    });
  });
});
