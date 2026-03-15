import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock global fetch
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

// Mock db
vi.mock("@/shared/db", () => ({
  db: {
    insert: vi.fn().mockReturnValue({
      values: vi.fn().mockReturnValue({
        onConflictDoUpdate: vi.fn().mockResolvedValue(undefined),
        onConflictDoNothing: vi.fn().mockResolvedValue(undefined),
      }),
    }),
    delete: vi.fn().mockReturnValue({
      where: vi.fn().mockResolvedValue(undefined),
    }),
  },
}));

// Mock embeddings
vi.mock("@/features/data-pipeline/lib/embeddings", () => ({
  generateEmbedding: vi.fn().mockResolvedValue(new Array(1536).fill(0.1)),
  chunkText: vi.fn((text: string) => [text]),
}));

// ---- HMDA ----
// HMDA source is mocked at module level for cron tests, so we test it directly here
describe("HMDA Data", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it("fetchHmdaAggregations returns aggregation data with loan counts", async () => {
    const mockResponse = {
      aggregations: [
        {
          loan_purpose: "Home purchase",
          loan_type: "Conventional",
          count: 15000,
          sum: 5000000000,
        },
        {
          loan_purpose: "Refinancing",
          loan_type: "FHA",
          count: 8000,
          sum: 2000000000,
        },
      ],
    };

    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve(mockResponse),
    });

    // Import directly since the module-level mock is for cron tests
    const { fetchHmdaAggregations } = await vi.importActual<
      typeof import("@/features/data-pipeline/sources/hmda")
    >("@/features/data-pipeline/sources/hmda");

    const result = await fetchHmdaAggregations({ year: 2023, state: "CA" });

    expect(result.aggregations).toHaveLength(2);
    expect(result.aggregations[0].count).toBe(15000);

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain("ffiec.cfpb.gov");
  });

  it("throws on API error", async () => {
    mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });

    const { fetchHmdaAggregations } = await vi.importActual<
      typeof import("@/features/data-pipeline/sources/hmda")
    >("@/features/data-pipeline/sources/hmda");

    await expect(
      fetchHmdaAggregations({ year: 2023, state: "CA" })
    ).rejects.toThrow();
  });
});

// ---- Well-Being Survey ----
// The well-being source is mocked at module level for cron tests.
// We test it by importing the actual module.
describe("Well-Being Survey", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it("stores benchmark records keyed by ageGroup, incomeLevel, educationLevel", async () => {
    const valuesMock = vi.fn().mockReturnValue({
      onConflictDoNothing: vi.fn().mockResolvedValue(undefined),
    });
    const insertMock = vi.fn().mockReturnValue({ values: valuesMock });
    vi.doMock("@/shared/db", () => ({
      db: {
        insert: insertMock,
      },
    }));

    const { ingestWellBeingSurvey } = await vi.importActual<
      typeof import("@/features/data-pipeline/sources/well-being")
    >("@/features/data-pipeline/sources/well-being");

    await ingestWellBeingSurvey();

    // Should have called insert at least once
    expect(insertMock).toHaveBeenCalled();
  });

  it("data includes scoreMean, scoreMedian, sampleSize fields", async () => {
    const valuesMock = vi.fn().mockReturnValue({
      onConflictDoNothing: vi.fn().mockResolvedValue(undefined),
    });
    const insertMock = vi.fn().mockReturnValue({ values: valuesMock });
    vi.doMock("@/shared/db", () => ({
      db: {
        insert: insertMock,
      },
    }));

    const { ingestWellBeingSurvey } = await vi.importActual<
      typeof import("@/features/data-pipeline/sources/well-being")
    >("@/features/data-pipeline/sources/well-being");

    await ingestWellBeingSurvey();

    // Verify the values passed include expected fields
    const firstCall = valuesMock.mock.calls[0]?.[0];
    if (Array.isArray(firstCall)) {
      const record = firstCall[0];
      expect(record).toHaveProperty("scoreMean");
      expect(record).toHaveProperty("scoreMedian");
      expect(record).toHaveProperty("sampleSize");
    } else if (firstCall) {
      expect(firstCall).toHaveProperty("scoreMean");
      expect(firstCall).toHaveProperty("scoreMedian");
      expect(firstCall).toHaveProperty("sampleSize");
    }
  });
});

// ---- Cron Endpoint ----
describe("Cron refresh-data endpoint", () => {
  beforeEach(() => {
    mockFetch.mockReset();
    vi.unstubAllEnvs();
  });

  it("returns 401 without valid Bearer token", async () => {
    vi.stubEnv("CRON_SECRET", "test-secret-123");

    const { GET } = await import(
      "@/app/api/cron/refresh-data/route"
    );

    const request = new Request("http://localhost/api/cron/refresh-data", {
      headers: {},
    });

    const response = await GET(request);
    expect(response.status).toBe(401);
  });

  it("returns 401 with wrong Bearer token", async () => {
    vi.stubEnv("CRON_SECRET", "test-secret-123");

    const { GET } = await import(
      "@/app/api/cron/refresh-data/route"
    );

    const request = new Request("http://localhost/api/cron/refresh-data", {
      headers: {
        authorization: "Bearer wrong-token",
      },
    });

    const response = await GET(request);
    expect(response.status).toBe(401);
  });

  it("returns 200 with valid CRON_SECRET Bearer token", async () => {
    vi.stubEnv("CRON_SECRET", "test-secret-123");

    // Mock all source ingestion modules to avoid actual API calls
    vi.mock("@/features/data-pipeline/sources/complaints", () => ({
      ingestCompanyStats: vi.fn().mockResolvedValue(10),
    }));
    vi.mock("@/features/data-pipeline/sources/ask-cfpb", () => ({
      ingestAskCfpbArticles: vi.fn().mockResolvedValue(20),
    }));
    vi.mock("@/features/data-pipeline/sources/hmda", () => ({
      fetchHmdaAggregations: vi.fn(),
      ingestHmdaData: vi.fn().mockResolvedValue(5),
    }));
    vi.mock("@/features/data-pipeline/sources/credit-cards", () => ({
      ingestCreditCardAgreements: vi.fn().mockResolvedValue(15),
    }));
    vi.mock("@/features/data-pipeline/sources/well-being", () => ({
      ingestWellBeingSurvey: vi.fn().mockResolvedValue(30),
    }));
    vi.mock("@/features/data-pipeline/sources/nonbank", () => ({
      ingestNonbankRegistry: vi.fn().mockResolvedValue(8),
    }));

    const { GET } = await import(
      "@/app/api/cron/refresh-data/route"
    );

    const request = new Request("http://localhost/api/cron/refresh-data", {
      headers: {
        authorization: "Bearer test-secret-123",
      },
    });

    const response = await GET(request);
    expect(response.status).toBe(200);

    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body).toHaveProperty("results");
  });
});
