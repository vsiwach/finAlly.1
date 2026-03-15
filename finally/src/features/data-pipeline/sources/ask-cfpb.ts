/**
 * Ask CFPB article fetcher and RAG ingestion pipeline.
 *
 * Fetches articles from the Ask CFPB JSON API, chunks text,
 * generates embeddings via OpenAI, and stores in pgvector for similarity search.
 */

import { db } from "@/shared/db";
import { askCfpbArticles } from "@/shared/db/schema/cfpb";
import { askCfpbEmbeddings } from "@/shared/db/schema/embeddings";
import { generateEmbedding, chunkText } from "../lib/embeddings";
import { withRetry, logProgress, batchProcess } from "../lib/ingest";
import { eq } from "drizzle-orm";

const ASK_CFPB_BASE =
  "https://www.consumerfinance.gov/ask-cfpb/search/json/";

/**
 * Topic categories to crawl for comprehensive coverage.
 * These cover the main consumer finance topics addressed by CFPB.
 */
const TOPIC_CATEGORIES = [
  "credit reports",
  "mortgages",
  "debt collection",
  "student loans",
  "bank accounts",
  "credit cards",
  "auto loans",
  "money transfers",
  "prepaid cards",
];

export interface AskCfpbArticle {
  question: string;
  url: string;
  text: string;
  preview?: string;
}

/**
 * Fetch Ask CFPB articles matching a search query.
 * Returns articles with question, url, and text fields.
 */
export async function fetchAskCfpbArticles(
  query: string
): Promise<AskCfpbArticle[]> {
  const url = `${ASK_CFPB_BASE}?q=${encodeURIComponent(query)}`;

  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`Ask CFPB API error: ${res.status}`);
  }

  const data = await res.json();
  return data.results ?? [];
}

/**
 * Ingest all Ask CFPB articles: fetch by topic, chunk, embed, and store.
 * Crawls all topic categories, deduplicates by URL, generates embeddings
 * for each chunk, and stores in both askCfpbArticles and askCfpbEmbeddings tables.
 */
export async function ingestAskCfpbArticles(): Promise<number> {
  logProgress("ask-cfpb", "Starting Ask CFPB article ingestion...");

  // Collect unique articles across all topic categories
  const articleMap = new Map<string, AskCfpbArticle>();

  for (const topic of TOPIC_CATEGORIES) {
    try {
      const articles = await withRetry(() => fetchAskCfpbArticles(topic));

      for (const article of articles) {
        if (!articleMap.has(article.url)) {
          articleMap.set(article.url, article);
        }
      }

      logProgress(
        "ask-cfpb",
        `Fetched ${articles.length} articles for topic "${topic}" (${articleMap.size} unique total)`
      );
    } catch (error) {
      console.error(
        `[ingest:ask-cfpb] Failed to fetch topic "${topic}":`,
        error
      );
    }
  }

  const allArticles = Array.from(articleMap.values());
  logProgress(
    "ask-cfpb",
    `Total unique articles: ${allArticles.length}. Starting embedding generation...`
  );

  let totalChunks = 0;

  await batchProcess(
    allArticles,
    5, // Process 5 articles at a time
    async (batch) => {
      for (const article of batch) {
        try {
          // Generate a stable ID from the URL
          const articleId = Buffer.from(article.url).toString("base64url");

          // Store the article
          await db
            .insert(askCfpbArticles)
            .values({
              id: articleId,
              question: article.question,
              url: article.url.startsWith("http")
                ? article.url
                : `https://www.consumerfinance.gov${article.url}`,
              fullText: article.text,
              preview: article.preview ?? article.text.slice(0, 200),
              category: null,
            })
            .onConflictDoUpdate({
              target: askCfpbArticles.id,
              set: {
                fullText: article.text,
                lastIngested: new Date(),
              },
            });

          // Delete old embeddings for this article
          await db
            .delete(askCfpbEmbeddings)
            .where(eq(askCfpbEmbeddings.articleId, articleId));

          // Chunk and embed
          const chunks = chunkText(article.text);

          for (let i = 0; i < chunks.length; i++) {
            const embedding = await generateEmbedding(chunks[i]);

            await db.insert(askCfpbEmbeddings).values({
              articleId,
              chunkIndex: i,
              chunkText: chunks[i],
              embedding,
            });

            totalChunks++;
          }
        } catch (error) {
          console.error(
            `[ingest:ask-cfpb] Failed to process article "${article.question}":`,
            error
          );
        }
      }
    },
    "ask-cfpb"
  );

  logProgress(
    "ask-cfpb",
    `Ingested ${allArticles.length} articles with ${totalChunks} total chunks`
  );

  return allArticles.length;
}
