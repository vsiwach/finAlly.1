/**
 * Chat agent tool implementations for CFPB knowledge base search
 * and consumer complaint lookup.
 *
 * These tools are called by the AI agent via tool calling during chat.
 */

import {
  generateEmbedding,
  searchSimilar,
} from "@/features/data-pipeline/lib/embeddings";
import { db } from "@/shared/db";
import { askCfpbArticles } from "@/shared/db/schema/cfpb";
import { searchComplaints } from "@/shared/lib/cfpb-client";
import { inArray } from "drizzle-orm";

/**
 * Search the CFPB Ask CFPB knowledge base using RAG (embedding similarity).
 * Returns relevant text chunks with their source article metadata for citations.
 */
export async function searchCfpbKnowledge(query: string) {
  const queryEmbedding = await generateEmbedding(query);
  const chunks = await searchSimilar(queryEmbedding, 5);

  if (chunks.length === 0) {
    return [];
  }

  // Fetch full article metadata for Perplexity-style source cards
  const articleIds = [...new Set(chunks.map((c) => c.article_id))];
  const articles = await db
    .select()
    .from(askCfpbArticles)
    .where(inArray(askCfpbArticles.id, articleIds));

  const articleMap = new Map(articles.map((a) => [a.id, a]));

  return chunks.map((chunk) => ({
    text: chunk.chunk_text,
    similarity: chunk.similarity,
    source: {
      title: articleMap.get(chunk.article_id)?.question ?? "CFPB Article",
      url: articleMap.get(chunk.article_id)?.url ?? "",
      preview: articleMap.get(chunk.article_id)?.preview ?? "",
    },
  }));
}

/**
 * Look up consumer complaints against a financial company via CFPB API.
 * Returns complaint count and recent complaint summaries.
 */
export async function lookupComplaints(company: string) {
  const data = await searchComplaints({
    search_term: company,
    size: 5,
    sort: "relevance",
  });

  return {
    totalComplaints: data.hits.total,
    recentComplaints: data.hits.hits.map((h) => ({
      product: h._source.product,
      issue: h._source.issue,
      narrative: h._source.complaint_what_happened?.slice(0, 200),
      date: h._source.date_received,
      companyResponse: h._source.company_response,
      timely: h._source.timely,
    })),
  };
}
