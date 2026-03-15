import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock embeddings module
vi.mock("@/features/data-pipeline/lib/embeddings", () => ({
  generateEmbedding: vi.fn(),
  searchSimilar: vi.fn(),
}));

// Mock db
vi.mock("@/shared/db", () => ({
  db: {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    where: vi.fn().mockResolvedValue([
      {
        id: "art-1",
        question: "What is a credit score?",
        url: "https://www.consumerfinance.gov/ask-cfpb/what-is-a-credit-score-en-315/",
        fullText: "A credit score is a number...",
        preview: "A credit score predicts how likely you are to pay back a loan on time.",
        category: "credit",
      },
      {
        id: "art-2",
        question: "How do I dispute a credit report error?",
        url: "https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-en-314/",
        fullText: "You can dispute errors...",
        preview: "You have the right to dispute any information in your credit report.",
        category: "credit",
      },
    ]),
  },
}));

// Mock cfpb-client
vi.mock("@/shared/lib/cfpb-client", () => ({
  searchComplaints: vi.fn(),
}));

// Mock drizzle-orm
vi.mock("drizzle-orm", () => ({
  eq: vi.fn(),
  inArray: vi.fn(),
}));

// Mock cfpb schema
vi.mock("@/shared/db/schema/cfpb", () => ({
  askCfpbArticles: {
    id: "id",
  },
}));

import { searchCfpbKnowledge, lookupComplaints } from "@/features/chat/lib/tools";
import { generateEmbedding, searchSimilar } from "@/features/data-pipeline/lib/embeddings";
import { searchComplaints } from "@/shared/lib/cfpb-client";

describe("searchCfpbKnowledge", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns results with text, similarity, and source (title, url, preview)", async () => {
    const mockEmbedding = [0.1, 0.2, 0.3];
    vi.mocked(generateEmbedding).mockResolvedValue(mockEmbedding);
    vi.mocked(searchSimilar).mockResolvedValue([
      {
        id: "emb-1",
        chunk_text: "A credit score is a number that predicts how likely you are to pay back a loan.",
        article_id: "art-1",
        similarity: 0.92,
      },
      {
        id: "emb-2",
        chunk_text: "You can dispute errors on your credit report by contacting the credit bureau.",
        article_id: "art-2",
        similarity: 0.87,
      },
    ]);

    const results = await searchCfpbKnowledge("What is a credit score?");

    expect(generateEmbedding).toHaveBeenCalledWith("What is a credit score?");
    expect(searchSimilar).toHaveBeenCalledWith(mockEmbedding, 5);
    expect(results).toHaveLength(2);

    expect(results[0]).toEqual({
      text: "A credit score is a number that predicts how likely you are to pay back a loan.",
      similarity: 0.92,
      source: {
        title: "What is a credit score?",
        url: "https://www.consumerfinance.gov/ask-cfpb/what-is-a-credit-score-en-315/",
        preview: "A credit score predicts how likely you are to pay back a loan on time.",
      },
    });

    expect(results[1].source).toEqual({
      title: "How do I dispute a credit report error?",
      url: "https://www.consumerfinance.gov/ask-cfpb/how-do-i-dispute-en-314/",
      preview: "You have the right to dispute any information in your credit report.",
    });
  });
});

describe("lookupComplaints", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns totalComplaints and recentComplaints array", async () => {
    vi.mocked(searchComplaints).mockResolvedValue({
      hits: {
        total: 12345,
        hits: [
          {
            _source: {
              complaint_id: "c1",
              company: "Bank of America",
              product: "Credit card",
              issue: "Billing disputes",
              complaint_what_happened:
                "I was charged twice for a purchase. " + "x".repeat(300),
              date_received: "2025-01-15",
              state: "CA",
              timely: "Yes",
              consumer_disputed: "No",
              company_response: "Closed with monetary relief",
            },
          },
        ],
      },
      aggregations: {},
    });

    const result = await lookupComplaints("Bank of America");

    expect(searchComplaints).toHaveBeenCalledWith({
      search_term: "Bank of America",
      size: 5,
      sort: "relevance",
    });

    expect(result.totalComplaints).toBe(12345);
    expect(result.recentComplaints).toHaveLength(1);
    expect(result.recentComplaints[0]).toEqual({
      product: "Credit card",
      issue: "Billing disputes",
      narrative: expect.any(String),
      date: "2025-01-15",
      companyResponse: "Closed with monetary relief",
      timely: "Yes",
    });

    // Narrative should be truncated to 200 chars
    expect(result.recentComplaints[0].narrative!.length).toBeLessThanOrEqual(200);
  });
});
