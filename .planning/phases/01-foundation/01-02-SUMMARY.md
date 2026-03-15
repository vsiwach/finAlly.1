---
phase: 01-foundation
plan: 02
subsystem: data-pipeline
tags: [cfpb-api, pgvector, embeddings, rag, openai, drizzle, vercel-cron, hmda, well-being]

# Dependency graph
requires:
  - "01-01: Drizzle ORM client and database connection"
provides:
  - "Typed CFPB Complaint API client (search, aggregation, suggest)"
  - "Ask CFPB RAG pipeline: fetch, chunk, embed, store in pgvector"
  - "6 CFPB data tables: askCfpbArticles, companyStats, hmdaData, creditCardAgreements, wellBeingSurvey, nonbankRegistry"
  - "pgvector embedding table with customType for vector(1536)"
  - "Well-being survey national benchmarks (17 demographic records)"
  - "Weekly cron endpoint with Bearer token authentication"
  - "HMDA aggregation fetcher via Data Browser API"
  - "Credit card agreement ingestion with HTML parsing"
  - "Nonbank registry enforcement actions ingestion"
affects: [02-financial-checkup, 03-ai-features, 04-company-report-cards]

# Tech tracking
tech-stack:
  added: ["@ai-sdk/openai", "ai"]
  patterns: [pgvector-custom-type, rag-pipeline, topic-crawling, cron-auth-gate, batch-ingestion, seed-data-benchmarks]

key-files:
  created:
    - finally/src/shared/db/schema/cfpb.ts
    - finally/src/shared/db/schema/embeddings.ts
    - finally/src/shared/lib/cfpb-client.ts
    - finally/src/features/data-pipeline/lib/embeddings.ts
    - finally/src/features/data-pipeline/lib/ingest.ts
    - finally/src/features/data-pipeline/sources/complaints.ts
    - finally/src/features/data-pipeline/sources/ask-cfpb.ts
    - finally/src/features/data-pipeline/sources/hmda.ts
    - finally/src/features/data-pipeline/sources/credit-cards.ts
    - finally/src/features/data-pipeline/sources/well-being.ts
    - finally/src/features/data-pipeline/sources/nonbank.ts
    - finally/src/app/api/cron/refresh-data/route.ts
    - finally/vercel.json
    - finally/tests/data-pipeline/complaints.test.ts
    - finally/tests/data-pipeline/ask-cfpb.test.ts
    - finally/tests/data-pipeline/embeddings.test.ts
    - finally/tests/data-pipeline/sources.test.ts
  modified:
    - finally/src/shared/db/index.ts
    - finally/package.json

key-decisions:
  - "OpenAI text-embedding-3-small (1536 dims) for Ask CFPB RAG embeddings via AI SDK"
  - "Drizzle customType for pgvector columns with string serialization"
  - "Seeded well-being benchmarks from published CFPB reports (17 demographic records) instead of bulk microdata download"
  - "Daily Vercel cron with Sunday check for weekly execution (Hobby plan compatible)"
  - "Topic-based crawling for Ask CFPB (9 categories) with URL-based deduplication"
  - "HMDA uses aggregation API only, not raw CSV downloads, to stay within serverless limits"

patterns-established:
  - "Data pipeline sources at src/features/data-pipeline/sources/ with ingest* export pattern"
  - "Shared ingestion utilities (withRetry, batchProcess, logProgress) at lib/ingest.ts"
  - "Cron auth via Bearer token matching CRON_SECRET env var"
  - "Each data source wrapped in try/catch in cron handler for independent failure"

requirements-completed: [DATA-01, DATA-02, DATA-03, DATA-04, DATA-05, DATA-06]

# Metrics
duration: 8min
completed: 2026-03-15
---

# Phase 1 Plan 2: CFPB Data Pipeline Summary

**6-source CFPB data pipeline with typed complaint API client, Ask CFPB RAG via pgvector + OpenAI embeddings, and authenticated weekly cron refresh -- 29 tests passing**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-15T18:16:04Z
- **Completed:** 2026-03-15T18:24:52Z
- **Tasks:** 2
- **Files modified:** 19

## Accomplishments
- Complete CFPB data infrastructure: 6 data tables + 1 embedding table with pgvector
- Typed CFPB Complaint API client with search, aggregation, and company suggest endpoints
- Ask CFPB RAG pipeline: topic crawling, text chunking with overlap, OpenAI embedding generation, pgvector storage and similarity search
- Well-being survey seeded with 17 CFPB-published demographic benchmark records
- HMDA, credit card agreements, and nonbank registry ingestion modules
- Authenticated cron endpoint with independent error handling per source

## Task Commits

Each task was committed atomically (TDD: test then feat):

1. **Task 1: CFPB schemas, complaint API client, and Ask CFPB RAG pipeline**
   - `d616f9a` (test) - failing tests for CFPB client, Ask CFPB, and embeddings
   - `f7c7abc` (feat) - implement schemas, API client, RAG pipeline, embedding utilities
2. **Task 2: Batch data sources and weekly cron job**
   - `a1af967` (test) - failing tests for batch sources and cron endpoint
   - `e715437` (feat) - implement HMDA, credit cards, well-being, nonbank, cron route

## Files Created/Modified
- `finally/src/shared/db/schema/cfpb.ts` - 6 CFPB data tables: askCfpbArticles, companyStats, hmdaData, creditCardAgreements, wellBeingSurvey, nonbankRegistry
- `finally/src/shared/db/schema/embeddings.ts` - pgvector embedding table with customType for vector(1536) columns
- `finally/src/shared/lib/cfpb-client.ts` - Typed CFPB Complaint API client: searchComplaints, getCompanyAggregations, suggestCompany
- `finally/src/features/data-pipeline/lib/embeddings.ts` - generateEmbedding (OpenAI), searchSimilar (pgvector cosine), chunkText (~500-token with overlap)
- `finally/src/features/data-pipeline/lib/ingest.ts` - withRetry (exponential backoff), batchProcess, logProgress
- `finally/src/features/data-pipeline/sources/complaints.ts` - ingestCompanyStats from CFPB aggregation API
- `finally/src/features/data-pipeline/sources/ask-cfpb.ts` - fetchAskCfpbArticles + ingestAskCfpbArticles (9-topic crawl, chunk, embed)
- `finally/src/features/data-pipeline/sources/hmda.ts` - fetchHmdaAggregations + ingestHmdaData (20 states, 2 years)
- `finally/src/features/data-pipeline/sources/credit-cards.ts` - ingestCreditCardAgreements with HTML/CSV fallback
- `finally/src/features/data-pipeline/sources/well-being.ts` - ingestWellBeingSurvey with 17 seeded benchmark records
- `finally/src/features/data-pipeline/sources/nonbank.ts` - ingestNonbankRegistry from enforcement actions page
- `finally/src/app/api/cron/refresh-data/route.ts` - Authenticated GET handler, Sunday-only execution, independent source error handling
- `finally/vercel.json` - Cron config: daily at 2am UTC
- `finally/src/shared/db/index.ts` - Updated to include cfpb + embeddings schemas
- `finally/tests/data-pipeline/complaints.test.ts` - 15 tests for complaint API client
- `finally/tests/data-pipeline/ask-cfpb.test.ts` - 5 tests for Ask CFPB fetcher and ingestion
- `finally/tests/data-pipeline/embeddings.test.ts` - 9 tests for embeddings, chunking, schemas
- `finally/tests/data-pipeline/sources.test.ts` - 7 tests for HMDA, well-being, cron auth

## Decisions Made
- Used OpenAI text-embedding-3-small (1536 dims) via AI SDK for cost-effective embeddings
- Drizzle customType for pgvector: serialize as `[n1,n2,...]` string, deserialize from string back to number array
- Seeded well-being benchmarks from published CFPB report values (7 age groups, 5 income levels, 5 education levels = 17 records) rather than downloading bulk microdata
- Daily Vercel cron with `new Date().getDay() === 0` Sunday check for Hobby plan compatibility
- Topic-based crawling for Ask CFPB across 9 consumer finance categories with URL-based deduplication
- HMDA uses aggregation API only (top 20 states, 2 years) to avoid multi-GB CSV downloads in serverless

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed @ai-sdk/openai mock in embedding tests**
- **Found during:** Task 1 GREEN phase
- **Issue:** Mock for openai exported a function wrapping embedding(), but @ai-sdk/openai exports openai as an object with embedding method
- **Fix:** Changed mock to `openai: { embedding: vi.fn() }` instead of `openai: vi.fn().mockReturnValue({ embedding: ... })`
- **Files modified:** finally/tests/data-pipeline/embeddings.test.ts
- **Committed in:** f7c7abc

**2. [Rule 1 - Bug] Fixed well-being and HMDA test mocking for module isolation**
- **Found during:** Task 2 GREEN phase
- **Issue:** Module-level vi.mock for cron tests conflicted with unit tests for HMDA and well-being
- **Fix:** Used vi.importActual for direct source tests, kept vi.mock for cron integration tests
- **Files modified:** finally/tests/data-pipeline/sources.test.ts
- **Committed in:** e715437

---

**Total deviations:** 2 auto-fixed (2 bugs in test mocking)
**Impact on plan:** Both fixes necessary for correct test isolation. No scope creep.

## Issues Encountered
None beyond the auto-fixed test mock issues above.

## User Setup Required

**OpenAI API Key** (for embedding generation):
1. Go to OpenAI Dashboard -> API Keys -> Create new secret key
2. Add `OPENAI_API_KEY=sk-...` to `.env.local`

**Cron Secret** (for authenticated cron endpoint):
1. Generate a random secret: `openssl rand -hex 32`
2. Add `CRON_SECRET=<generated-value>` to `.env.local` and Vercel environment variables

**Database** (pgvector extension):
1. Run `npx drizzle-kit push` to create tables
2. Run SQL: `CREATE EXTENSION IF NOT EXISTS vector;`
3. Run SQL: `CREATE INDEX ON ask_cfpb_embeddings USING hnsw (embedding vector_cosine_ops);`

## Next Phase Readiness
- All 6 CFPB data sources have typed ingestion modules ready for use
- Complaint API client ready for real-time search in company report cards (Phase 4)
- Ask CFPB RAG pipeline ready for AI agent retrieval (Phase 3)
- Well-being benchmarks ready for Phase 2 scoring comparisons
- Weekly cron configured and ready for deployment
- 71 total tests passing (29 data pipeline + 42 existing)

## Self-Check: PASSED

All 13 key files verified present. All 4 task commits verified in git log.

---
*Phase: 01-foundation*
*Completed: 2026-03-15*
