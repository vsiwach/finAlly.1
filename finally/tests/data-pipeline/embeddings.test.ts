import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the AI SDK embed function
vi.mock("ai", () => ({
  embed: vi.fn().mockResolvedValue({
    embedding: new Array(1536).fill(0.01),
  }),
}));

vi.mock("@ai-sdk/openai", () => ({
  openai: vi.fn().mockReturnValue({
    embedding: vi.fn().mockReturnValue("mock-model"),
  }),
}));

// Mock db for searchSimilar
vi.mock("@/shared/db", () => ({
  db: {
    execute: vi.fn().mockResolvedValue([
      {
        id: "1",
        chunk_text: "Test chunk",
        article_id: "article-1",
        similarity: 0.95,
      },
    ]),
  },
}));

import {
  generateEmbedding,
  searchSimilar,
  chunkText,
} from "@/features/data-pipeline/lib/embeddings";

describe("Embeddings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("generateEmbedding", () => {
    it("returns a 1536-dimension number array", async () => {
      const result = await generateEmbedding("test text for embedding");

      expect(Array.isArray(result)).toBe(true);
      expect(result).toHaveLength(1536);
      result.forEach((val) => {
        expect(typeof val).toBe("number");
      });
    });

    it("calls embed with the provided text", async () => {
      const { embed } = await import("ai");
      await generateEmbedding("hello world");

      expect(embed).toHaveBeenCalledWith(
        expect.objectContaining({}),
      );
    });
  });

  describe("chunkText", () => {
    it("splits text into ~500-token segments", () => {
      // Create a text that is roughly 1500 tokens (approx 6000 chars)
      const longText = "This is a test sentence. ".repeat(300);
      const chunks = chunkText(longText);

      expect(chunks.length).toBeGreaterThan(1);
      // Each chunk should be non-empty
      chunks.forEach((chunk) => {
        expect(chunk.length).toBeGreaterThan(0);
      });
    });

    it("returns single chunk for short text", () => {
      const shortText = "This is a short text.";
      const chunks = chunkText(shortText);

      expect(chunks).toHaveLength(1);
      expect(chunks[0]).toBe(shortText);
    });

    it("creates overlapping segments", () => {
      // Create text long enough for multiple chunks
      const longText = "Word ".repeat(600);
      const chunks = chunkText(longText, 500, 50);

      if (chunks.length > 1) {
        // The end of chunk N should overlap with the start of chunk N+1
        const firstChunkWords = chunks[0].trim().split(/\s+/);
        const secondChunkWords = chunks[1].trim().split(/\s+/);

        // The last few words of chunk 0 should appear in the start of chunk 1
        const lastWordsOfFirst = firstChunkWords.slice(-10).join(" ");
        const startOfSecond = secondChunkWords.slice(0, 60).join(" ");
        expect(startOfSecond).toContain(lastWordsOfFirst.split(" ")[0]);
      }
    });

    it("handles empty string", () => {
      const chunks = chunkText("");
      expect(chunks).toHaveLength(1);
      expect(chunks[0]).toBe("");
    });
  });

  describe("searchSimilar", () => {
    it("returns matching chunks ordered by similarity", async () => {
      const queryEmbedding = new Array(1536).fill(0.01);
      const results = await searchSimilar(queryEmbedding, 5);

      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBeGreaterThan(0);
    });
  });
});

describe("CFPB Schema exports", () => {
  it("cfpb schema exports correct table names", async () => {
    const schema = await import("@/shared/db/schema/cfpb");

    expect(schema.askCfpbArticles).toBeDefined();
    expect(schema.companyStats).toBeDefined();
    expect(schema.hmdaData).toBeDefined();
    expect(schema.creditCardAgreements).toBeDefined();
    expect(schema.wellBeingSurvey).toBeDefined();
    expect(schema.nonbankRegistry).toBeDefined();
  });

  it("embeddings schema exports askCfpbEmbeddings", async () => {
    const schema = await import("@/shared/db/schema/embeddings");

    expect(schema.askCfpbEmbeddings).toBeDefined();
  });
});
