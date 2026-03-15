import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

// Mock the embeddings module
vi.mock("@/features/data-pipeline/lib/embeddings", () => ({
  generateEmbedding: vi.fn().mockResolvedValue(new Array(1536).fill(0.1)),
  chunkText: vi.fn((text: string) => {
    // Simple mock: split into 500-char chunks
    const chunks: string[] = [];
    for (let i = 0; i < text.length; i += 500) {
      chunks.push(text.slice(i, i + 500));
    }
    return chunks.length > 0 ? chunks : [text];
  }),
}));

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

import {
  fetchAskCfpbArticles,
  ingestAskCfpbArticles,
} from "@/features/data-pipeline/sources/ask-cfpb";

describe("Ask CFPB", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  describe("fetchAskCfpbArticles", () => {
    it("returns array with question, url, text fields", async () => {
      const mockResponse = {
        query: "credit score",
        results: [
          {
            question: "What is a credit score?",
            url: "/ask-cfpb/what-is-a-credit-score-en-315/",
            text: "A credit score is a number that rates your credit risk...",
            preview: "A credit score is a number...",
          },
          {
            question: "How do I get my credit score?",
            url: "/ask-cfpb/how-do-i-get-my-credit-score-en-316/",
            text: "You can get your credit score from many sources...",
            preview: "You can get your credit score...",
          },
        ],
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await fetchAskCfpbArticles("credit score");
      expect(result).toHaveLength(2);
      expect(result[0]).toHaveProperty("question");
      expect(result[0]).toHaveProperty("url");
      expect(result[0]).toHaveProperty("text");
      expect(result[0].question).toBe("What is a credit score?");
    });

    it("constructs correct URL with encoded query", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ query: "test", results: [] }),
      });

      await fetchAskCfpbArticles("credit score");

      const calledUrl = mockFetch.mock.calls[0][0] as string;
      expect(calledUrl).toContain("ask-cfpb/search/json/");
      expect(calledUrl).toContain("q=credit%20score");
    });

    it("returns empty array for no results", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ query: "xyznonexistent", results: [] }),
      });

      const result = await fetchAskCfpbArticles("xyznonexistent");
      expect(result).toEqual([]);
    });

    it("throws on API error", async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 503 });

      await expect(fetchAskCfpbArticles("test")).rejects.toThrow();
    });
  });

  describe("ingestAskCfpbArticles", () => {
    it("crawls multiple topic categories", async () => {
      // Mock fetch to return results for each category
      mockFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            query: "test",
            results: [
              {
                question: "Test question",
                url: "/ask-cfpb/test-1/",
                text: "Test article text for embedding generation.",
                preview: "Test preview",
              },
            ],
          }),
      });

      await ingestAskCfpbArticles();

      // Should have been called multiple times (once per topic category)
      expect(mockFetch.mock.calls.length).toBeGreaterThan(1);
    });
  });
});
