/**
 * Embedding generation and similarity search for Ask CFPB RAG pipeline.
 *
 * Uses OpenAI text-embedding-3-small (1536 dimensions) via the AI SDK.
 * Stores and retrieves embeddings from pgvector in Neon Postgres.
 */

import { embed } from "ai";
import { openai } from "@ai-sdk/openai";
import { db } from "@/shared/db";
import { sql } from "drizzle-orm";

/**
 * Generate a 1536-dimension embedding for the given text.
 * Uses OpenAI text-embedding-3-small via AI SDK.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const result = await embed({
    model: openai.embedding("text-embedding-3-small"),
    value: text,
  });

  return result.embedding;
}

/**
 * Search for similar chunks in the askCfpbEmbeddings table using cosine distance.
 * Returns the most similar chunks ordered by similarity (highest first).
 */
export async function searchSimilar(
  queryEmbedding: number[],
  limit: number = 5
): Promise<
  Array<{
    id: string;
    chunk_text: string;
    article_id: string;
    similarity: number;
  }>
> {
  const embeddingStr = `[${queryEmbedding.join(",")}]`;

  const results = await db.execute(
    sql`SELECT id, chunk_text, article_id,
        1 - (embedding <=> ${embeddingStr}::vector) as similarity
        FROM ask_cfpb_embeddings
        ORDER BY embedding <=> ${embeddingStr}::vector
        LIMIT ${limit}`
  );

  return results as unknown as Array<{
    id: string;
    chunk_text: string;
    article_id: string;
    similarity: number;
  }>;
}

/**
 * Split text into chunks of approximately `maxTokens` tokens with overlap.
 * Uses a simple word-based approximation: ~4 characters per token.
 *
 * @param text - The text to split
 * @param maxTokens - Target max tokens per chunk (default 500)
 * @param overlap - Number of tokens to overlap between chunks (default 50)
 * @returns Array of text chunks
 */
export function chunkText(
  text: string,
  maxTokens: number = 500,
  overlap: number = 50
): string[] {
  if (!text || text.length === 0) {
    return [""];
  }

  const words = text.split(/\s+/);

  // Approximate tokens: ~0.75 tokens per word (conservative)
  // Actually, for English text, ~1.3 tokens per word is common
  // Use words directly as rough token approximation
  const maxWords = Math.floor(maxTokens * 0.75);
  const overlapWords = Math.floor(overlap * 0.75);

  if (words.length <= maxWords) {
    return [text];
  }

  const chunks: string[] = [];
  let start = 0;

  while (start < words.length) {
    const end = Math.min(start + maxWords, words.length);
    const chunk = words.slice(start, end).join(" ");
    chunks.push(chunk);

    if (end >= words.length) {
      break;
    }

    // Move start forward by (maxWords - overlap) to create overlap
    start = start + maxWords - overlapWords;
  }

  return chunks;
}
