import {
  pgTable,
  text,
  integer,
  index,
  timestamp,
} from "drizzle-orm/pg-core";
import { customType } from "drizzle-orm/pg-core";
import crypto from "crypto";

/**
 * Custom pgvector column type for 1536-dimension embeddings.
 * Matches OpenAI text-embedding-3-small output dimensions.
 *
 * IMPORTANT: Before using, enable pgvector extension:
 *   CREATE EXTENSION IF NOT EXISTS vector;
 *
 * After table creation, add HNSW index for fast similarity search:
 *   CREATE INDEX ON ask_cfpb_embeddings USING hnsw (embedding vector_cosine_ops);
 */
const vector = customType<{ data: number[]; driverType: string }>({
  dataType() {
    return "vector(1536)";
  },
  toDriver(value: number[]) {
    return `[${value.join(",")}]`;
  },
  fromDriver(value: unknown) {
    if (typeof value === "string") {
      return value
        .replace(/^\[/, "")
        .replace(/\]$/, "")
        .split(",")
        .map(Number);
    }
    return value as number[];
  },
});

export const askCfpbEmbeddings = pgTable(
  "ask_cfpb_embeddings",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    articleId: text("article_id").notNull(),
    chunkIndex: integer("chunk_index").notNull(),
    chunkText: text("chunk_text").notNull(),
    embedding: vector("embedding").notNull(),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => [index("article_id_idx").on(table.articleId)]
);
