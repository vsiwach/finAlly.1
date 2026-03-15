# Architecture Patterns

**Domain:** Consumer finance AI advocacy agent
**Researched:** 2026-03-15
**Confidence:** MEDIUM (based on training knowledge of Plaid, CFPB APIs, Vercel AI SDK, Next.js patterns -- web verification unavailable)

## Recommended Architecture

FinAlly is a **server-centric Next.js application** with three major subsystems: a **financial data integration layer** (Plaid + CFPB), an **AI agent layer** (LLM with RAG and tools), and a **guided workflow engine** (step-based user flows). These connect through a shared data layer (Neon Postgres via Drizzle ORM) and a unified API surface (Next.js Route Handlers + Server Actions).

```
+------------------------------------------------------------------+
|                        BROWSER (Client)                          |
|                                                                  |
|  +------------------+  +------------------+  +-----------------+ |
|  | Plaid Link       |  | Chat UI          |  | Workflow UI     | |
|  | (Drop-in Widget) |  | (useChat v6)     |  | (Step Engine)   | |
|  +--------+---------+  +--------+---------+  +--------+--------+ |
|           |                      |                     |          |
+-----------+----------------------+---------------------+----------+
            |                      |                     |
+-----------v----------------------v---------------------v----------+
|                     NEXT.JS SERVER (App Router)                   |
|                                                                   |
|  +---------------------+  +---------------------+                |
|  | Route Handlers       |  | Server Actions       |               |
|  | /api/chat            |  | linkAccount()        |               |
|  | /api/plaid/*         |  | submitComplaint()    |               |
|  | /api/webhooks/plaid  |  | saveAssessment()     |               |
|  +----------+-----------+  +----------+----------+                |
|             |                         |                           |
|  +----------v-------------------------v----------+                |
|  |              SERVICE LAYER                    |                |
|  |                                               |                |
|  |  +---------------+  +------------------+      |                |
|  |  | Plaid Service |  | CFPB Data Service|      |                |
|  |  +---------------+  +------------------+      |                |
|  |  +---------------+  +------------------+      |                |
|  |  | AI Agent      |  | Workflow Engine  |      |                |
|  |  +---------------+  +------------------+      |                |
|  |  +---------------+  +------------------+      |                |
|  |  | Detection Svc |  | Scoring Service  |      |                |
|  |  +---------------+  +------------------+      |                |
|  +-----------------------------------------------+                |
|             |                                                     |
|  +----------v-----------+                                         |
|  |    DATA LAYER        |                                         |
|  |  Drizzle ORM         |                                         |
|  |  Neon Postgres        |                                         |
|  |  + pgvector extension |                                         |
|  +----------+-----------+                                         |
+-----------+-+---+-------------------------------------------------+
            | |   |
   +--------+ |   +----------+
   |          |              |
   v          v              v
 Plaid     Anthropic     CFPB APIs
 API       Claude API    (Public)
```

## Component Boundaries

| Component | Responsibility | Communicates With | Location |
|-----------|---------------|-------------------|----------|
| **Plaid Link (Client)** | Account connection UI widget | Plaid Service (via server) | `src/features/plaid/components/` |
| **Chat UI** | Message display, input, streaming | AI Agent (via /api/chat) | `src/features/chat/components/` |
| **Workflow UI** | Step-by-step guided flows | Workflow Engine (via Server Actions) | `src/features/workflows/components/` |
| **Plaid Service** | Token management, API calls, data sync | Plaid API, Data Layer | `src/shared/services/plaid/` |
| **CFPB Data Service** | Fetching, caching, normalizing CFPB data | CFPB APIs, Data Layer | `src/shared/services/cfpb/` |
| **AI Agent** | LLM orchestration, tool calling, RAG | Anthropic API, all services | `src/features/chat/agent/` |
| **Workflow Engine** | Step definitions, state machine, branching logic | Data Layer, all services | `src/features/workflows/engine/` |
| **Detection Service** | Fee/rate/pattern analysis on transaction data | Data Layer (reads Plaid-synced data) | `src/features/detection/` |
| **Scoring Service** | Financial well-being scoring + benchmarking | Data Layer, CFPB survey data | `src/features/report-card/` |
| **Data Layer** | ORM, migrations, queries, vector search | Neon Postgres | `src/shared/db/` |

### Boundary Rules (from MEMORY.md modular architecture)

1. **Features never import from other features.** Chat does not import from detection; detection does not import from workflows.
2. **Features import from shared only.** Plaid Service and CFPB Data Service live in `src/shared/` because multiple features need them.
3. **The AI Agent is the integration point.** When the chat needs detection results or scoring data, the agent calls those services via tool definitions -- it does not import feature code directly. Tools are defined in `src/features/chat/agent/tools/` and they call into `src/shared/` services.
4. **App routes are thin.** `src/app/` contains only routing and layout; all logic lives in features/shared.

## Data Flow

### 1. Plaid Account Connection Flow

```
User clicks "Connect Account"
  -> Client renders Plaid Link (drop-in widget)
  -> Client calls POST /api/plaid/create-link-token
     -> Server calls plaid.linkTokenCreate({ user_id, products: ['transactions'] })
     -> Returns link_token to client
  -> Plaid Link opens, user authenticates with bank
  -> Plaid Link returns public_token to client
  -> Client calls POST /api/plaid/exchange-token { public_token }
     -> Server calls plaid.itemPublicTokenExchange({ public_token })
     -> Receives access_token + item_id
     -> ENCRYPTS access_token, stores in DB (plaid_items table)
     -> Triggers initial data sync (accounts + transactions)
     -> Returns success to client
```

**Critical: access_token is a permanent credential.** It must be encrypted at rest (AES-256-GCM or similar), never logged, never sent to the client. One access_token per Plaid Item (one bank connection).

### 2. Transaction Data Sync Flow

```
Trigger: Initial connection OR Plaid webhook OR manual refresh
  -> Plaid Service calls plaid.transactionsSync({ access_token, cursor })
     (cursor-based pagination, returns added/modified/removed)
  -> Normalize transactions into internal schema
  -> Upsert into transactions table
  -> Update sync cursor in plaid_items table
  -> Trigger Detection Service analysis on new transactions
     -> Detection runs fee/rate/pattern analysis
     -> Stores findings in detection_results table
```

**Use `transactionsSync` (not `transactionsGet`).** Sync is the modern cursor-based endpoint that handles incremental updates efficiently. Confidence: MEDIUM -- verify this is still the recommended approach in current Plaid docs.

### 3. CFPB Data Pipeline Flow

```
CFPB data has two tiers:

Tier 1 - Live API (query at runtime):
  - Complaint Database API: Search/filter/aggregate complaints
  - Ask CFPB JSON API: Search Q&A articles
  - HMDA API: Query mortgage disclosure data

Tier 2 - Batch Ingestion (sync periodically):
  - Credit card agreements (scrape/download)
  - Prepaid account agreements
  - Financial well-being survey benchmarks
  - National survey data
  - Nonbank registry data

Pipeline:
  -> Cron job (Vercel Cron or similar) triggers daily/weekly
  -> CFPB Data Service fetches from Tier 2 sources
  -> Normalizes into internal schema
  -> Generates embeddings (for RAG) via embedding model
  -> Stores in Postgres (pgvector for embeddings, regular tables for structured data)
  -> Updates freshness metadata

For Tier 1, runtime queries go directly to CFPB APIs with caching:
  -> Check cache (Redis or in-memory with TTL)
  -> If miss, query CFPB API
  -> Normalize response
  -> Cache with appropriate TTL (complaints: 1hr, Ask CFPB: 24hr)
  -> Return to caller
```

### 4. AI Agent Chat Flow

```
User sends message
  -> Client useChat().sendMessage({ text: "..." })
  -> POST /api/chat with message history
  -> Route handler:
     1. Load user context (Plaid accounts, detection results, scores)
     2. Build system prompt with user financial context
     3. Call streamText() with:
        - model: anthropic('claude-sonnet-4-20250514') or similar
        - system: contextual prompt
        - messages: conversation history
        - tools: [searchComplaints, getAccountInfo, analyzeTransactions,
                  getWellBeingScore, searchAskCFPB, startWorkflow, ...]
        - stopWhen: stepCountIs(5)  // allow multi-step reasoning
     4. Return result.toUIMessageStreamResponse()
  -> Client streams response, renders tool call results inline
```

**The agent is tool-augmented, not RAG-only.** RAG (vector search over CFPB content) is one tool among many. The agent also has tools to query structured data, trigger detection analysis, start workflows, and look up specific account information. This gives the LLM flexibility to choose the right information source.

### 5. Guided Workflow Flow

```
Workflow triggered (by user selection OR agent recommendation)
  -> Workflow Engine loads workflow definition (JSON/code)
  -> Each step has:
     - type: question | info | action | branch | ai-analysis
     - For "question": renders form, collects input, stores in workflow state
     - For "info": displays educational content (from CFPB Ask data)
     - For "action": calls a service (e.g., pull credit report, file complaint)
     - For "branch": evaluates condition on workflow state, picks next step
     - For "ai-analysis": sends accumulated state to LLM for personalized guidance
  -> Workflow state persisted in DB (workflow_sessions table)
  -> User can pause and resume
  -> Workflow completion triggers follow-up actions (e.g., save results, create tasks)
```

### 6. Complaint Filing Flow

```
Misbehavior detected (or user-initiated)
  -> Detection Service provides evidence (fees, rates, patterns)
  -> AI Agent drafts complaint narrative using:
     - User's Plaid transaction data as evidence
     - CFPB complaint database for similar complaints (what worked)
     - CFPB Ask CFPB for relevant consumer rights
  -> User reviews and edits draft
  -> Complaint metadata structured (product, issue, company, state, etc.)
  -> Submit to CFPB (likely web form automation or API if available)
  -> Track status in DB (complaints table)
  -> Periodic check for company response
  -> If unresolved, suggest escalation paths
```

## Patterns to Follow

### Pattern 1: Service Layer Abstraction

All external API calls go through service modules. Never call Plaid or CFPB APIs directly from route handlers or components.

**What:** Thin service wrappers that handle auth, retries, error normalization, and caching.
**Why:** External APIs change, rate-limit, and fail. Centralizing calls makes the system resilient and testable.

```typescript
// src/shared/services/plaid/client.ts
import { PlaidApi, Configuration, PlaidEnvironments } from 'plaid';

const config = new Configuration({
  basePath: PlaidEnvironments[process.env.PLAID_ENV!],
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID!,
      'PLAID-SECRET': process.env.PLAID_SECRET!,
    },
  },
});

export const plaidClient = new PlaidApi(config);

// src/shared/services/plaid/transactions.ts
export async function syncTransactions(itemId: string) {
  const item = await db.query.plaidItems.findFirst({
    where: eq(plaidItems.id, itemId),
  });
  const accessToken = decrypt(item.encryptedAccessToken);

  let cursor = item.transactionsCursor;
  let hasMore = true;

  while (hasMore) {
    const response = await plaidClient.transactionsSync({
      access_token: accessToken,
      cursor: cursor || undefined,
    });

    // Process added, modified, removed transactions
    await processTransactionUpdates(itemId, response.data);

    cursor = response.data.next_cursor;
    hasMore = response.data.has_more;
  }

  await db.update(plaidItems)
    .set({ transactionsCursor: cursor })
    .where(eq(plaidItems.id, itemId));
}
```

### Pattern 2: AI Agent Tool Definitions (Vercel AI SDK v6)

**What:** Define tools using AI SDK v6's `tool()` function with `inputSchema` (not `parameters`).
**Why:** Lets the LLM dynamically choose which data sources and actions to use based on user intent.

```typescript
// src/features/chat/agent/tools/search-complaints.ts
import { tool } from 'ai';
import { z } from 'zod';
import { searchComplaints } from '@/shared/services/cfpb/complaints';

export const searchComplaintsTool = tool({
  description: 'Search CFPB consumer complaints database for complaints against a company or about a financial product',
  inputSchema: z.object({
    company: z.string().optional().describe('Company name to search for'),
    product: z.string().optional().describe('Financial product type'),
    issue: z.string().optional().describe('Issue description'),
    limit: z.number().default(10),
  }),
  execute: async ({ company, product, issue, limit }) => {
    const results = await searchComplaints({ company, product, issue, limit });
    return {
      total: results.total,
      complaints: results.complaints.map(c => ({
        id: c.complaint_id,
        product: c.product,
        issue: c.issue,
        company: c.company,
        narrative: c.complaint_what_happened,
        response: c.company_response,
        timely: c.timely_response,
      })),
    };
  },
});
```

### Pattern 3: Encrypted Credential Storage

**What:** Plaid access tokens encrypted at rest using application-level encryption.
**Why:** Access tokens are permanent credentials to user bank accounts. Database compromise must not expose them.

```typescript
// src/shared/lib/encryption.ts
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY = Buffer.from(process.env.ENCRYPTION_KEY!, 'hex'); // 32 bytes

export function encrypt(plaintext: string): string {
  const iv = randomBytes(16);
  const cipher = createCipheriv(ALGORITHM, KEY, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  // Store as: iv:tag:ciphertext (all base64)
  return `${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decrypt(encoded: string): string {
  const [ivB64, tagB64, ciphertextB64] = encoded.split(':');
  const iv = Buffer.from(ivB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const ciphertext = Buffer.from(ciphertextB64, 'base64');
  const decipher = createDecipheriv(ALGORITHM, KEY, iv);
  decipher.setAuthTag(tag);
  return decipher.update(ciphertext) + decipher.final('utf8');
}
```

### Pattern 4: Workflow State Machine

**What:** Workflows defined as declarative step graphs with typed state, persisted in DB.
**Why:** Financial decisions require structured multi-step flows that survive page refreshes and can be resumed.

```typescript
// src/features/workflows/engine/types.ts
type WorkflowStep = {
  id: string;
  type: 'question' | 'info' | 'action' | 'branch' | 'ai-analysis';
  title: string;
  // For 'question': form schema
  schema?: z.ZodType;
  // For 'branch': condition -> next step mapping
  branches?: Record<string, string>;
  // For 'action': service call
  action?: (state: WorkflowState) => Promise<unknown>;
  // Default next step
  next?: string;
};

type WorkflowDefinition = {
  id: string;
  name: string;
  steps: Record<string, WorkflowStep>;
  initialStep: string;
};

type WorkflowSession = {
  id: string;
  userId: string;
  workflowId: string;
  currentStep: string;
  state: Record<string, unknown>; // accumulated answers/results
  status: 'active' | 'paused' | 'completed' | 'abandoned';
  createdAt: Date;
  updatedAt: Date;
};
```

### Pattern 5: Context-Enriched System Prompts

**What:** Build the AI agent's system prompt dynamically with the user's financial context.
**Why:** Generic prompts produce generic answers. The agent needs to know the user's actual financial situation.

```typescript
// src/features/chat/agent/build-system-prompt.ts
export async function buildSystemPrompt(userId: string): Promise<string> {
  const [accounts, recentDetections, score, activeWorkflows] = await Promise.all([
    getPlaidAccountSummary(userId),
    getRecentDetections(userId),
    getWellBeingScore(userId),
    getActiveWorkflows(userId),
  ]);

  return `You are FinAlly, a consumer finance advocacy agent. You are NOT a financial advisor.
You help users understand their finances and advocate for their consumer rights.

## User's Financial Context
${accounts ? `### Accounts\n${formatAccounts(accounts)}` : 'No accounts connected yet.'}
${recentDetections.length > 0 ? `### Detected Issues\n${formatDetections(recentDetections)}` : ''}
${score ? `### Financial Well-Being Score: ${score.value}/100 (National avg: ${score.nationalAvg})` : ''}
${activeWorkflows.length > 0 ? `### Active Workflows\n${formatWorkflows(activeWorkflows)}` : ''}

## Rules
- Never provide investment advice or specific financial product recommendations without complaint data context
- Always cite CFPB sources when sharing consumer rights information
- If you detect a potential issue, explain what it means and offer to help the user take action
- Frame everything as advocacy and education, not financial advice
`;
}
```

## Anti-Patterns to Avoid

### Anti-Pattern 1: Storing Plaid Tokens in Plain Text
**What:** Saving access_token directly in the database without encryption.
**Why bad:** A database breach exposes permanent access to all users' bank accounts. Unlike passwords, Plaid tokens don't expire.
**Instead:** Application-level encryption (AES-256-GCM) with keys in environment variables, separate from the database.

### Anti-Pattern 2: Monolithic AI Agent with All Logic in System Prompt
**What:** Stuffing all CFPB knowledge, detection rules, and workflow logic into a giant system prompt.
**Why bad:** Exceeds context limits, makes responses slow and expensive, mixes concerns.
**Instead:** Keep the system prompt focused on persona/rules/user context. Give the agent tools to fetch specific knowledge on demand. Let the LLM decide what information it needs.

### Anti-Pattern 3: Client-Side Plaid API Calls
**What:** Calling Plaid endpoints from the browser.
**Why bad:** Exposes API keys. Plaid secret must never leave the server.
**Instead:** All Plaid calls go through Next.js Route Handlers. Only the Link widget runs client-side (it's designed for that).

### Anti-Pattern 4: Syncing All CFPB Data Into Local Database
**What:** Downloading the entire 14M+ complaint database into Postgres.
**Why bad:** Massive storage, stale data, unnecessary when CFPB provides a fast search API.
**Instead:** Tier the data strategy. Use CFPB's API for real-time searches (complaints, HMDA). Only batch-ingest data that needs embeddings for RAG (Ask CFPB articles, agreements) or that has no API (survey benchmarks).

### Anti-Pattern 5: Feature-to-Feature Imports
**What:** The chat feature directly importing detection logic or workflow engine internals.
**Why bad:** Creates tight coupling, circular dependencies, makes features impossible to develop independently.
**Instead:** Features communicate through shared services and the AI agent's tool layer. The agent calls detection as a tool; it doesn't import detection code.

## Database Schema Overview

```sql
-- Core user identity
users (id, email, name, created_at, updated_at)

-- Plaid connections (one per bank)
plaid_items (id, user_id, item_id, encrypted_access_token, institution_id,
             institution_name, transactions_cursor, consent_expiration,
             status, created_at, updated_at)

-- Synced from Plaid
plaid_accounts (id, plaid_item_id, user_id, account_id, name, type,
                subtype, current_balance, available_balance, currency,
                last_synced_at)

-- Synced via transactionsSync
transactions (id, user_id, plaid_account_id, transaction_id, amount,
              category, merchant_name, date, pending,
              created_at)

-- Detection analysis results
detection_results (id, user_id, transaction_id, type, severity,
                   description, evidence_json, status, created_at)

-- Financial well-being assessment
assessments (id, user_id, responses_json, score, percentile,
             created_at)

-- Workflow state
workflow_sessions (id, user_id, workflow_id, current_step,
                   state_json, status, created_at, updated_at)

-- Chat history
conversations (id, user_id, title, created_at, updated_at)
messages (id, conversation_id, role, content, tool_calls_json,
          created_at)

-- CFPB knowledge base (for RAG)
cfpb_articles (id, source, title, content, category,
               embedding vector(1536), updated_at)

-- Complaint drafts and submissions
complaint_drafts (id, user_id, company, product, issue, narrative,
                  evidence_json, status, cfpb_complaint_id,
                  created_at, updated_at)
```

## Scalability Considerations

| Concern | At 100 users | At 10K users | At 1M users |
|---------|-------------|-------------|-------------|
| **Plaid sync** | Direct API calls, sync on demand | Background queue (Inngest/QStash), webhook-driven sync | Dedicated sync workers, partitioned by institution |
| **CFPB API** | Direct calls with simple cache | Redis cache layer, deduplicate identical queries | Local replica of hot data, CDN for static content |
| **LLM costs** | Claude Sonnet for all, ~$0.01/chat turn | Tiered: Haiku for simple Q&A, Sonnet for analysis | Aggressive caching of common answers, fine-tuned smaller model for triage |
| **Vector search** | pgvector on same DB | Dedicated pgvector instance or Pinecone | Purpose-built vector DB (Pinecone/Weaviate) |
| **Transaction storage** | Single table, simple indexes | Partitioned by user_id and date | Time-series partitioning, archive old data |
| **Auth** | NextAuth.js or custom JWT | Same, add rate limiting | Same, add session management service |

For v1 (targeting 100-1000 users), keep it simple: everything in Neon Postgres, pgvector for embeddings, direct API calls with caching. Do not over-engineer.

## Suggested Build Order

Based on dependency analysis, components should be built in this order:

```
Phase 1: Foundation
  |- Data Layer (DB schema, Drizzle ORM, migrations)
  |- Auth (user accounts, sessions)
  |- CFPB Data Service (Tier 1: live API clients for complaints + Ask CFPB)

Phase 2: Financial Data
  |- Plaid Service (Link flow, token exchange, account sync)
  |- Transaction sync (transactionsSync endpoint)
  |- Basic account dashboard UI

Phase 3: Intelligence
  |- Scoring Service (well-being assessment + benchmarks)
  |- Detection Service (fee/rate/pattern analysis)
  |- CFPB Data Pipeline (Tier 2: batch ingestion + embeddings for RAG)

Phase 4: AI Agent
  |- Chat infrastructure (streaming, history)
  |- Tool definitions (complaints search, account info, detection results, RAG)
  |- Context-enriched system prompts

Phase 5: Workflows & Advocacy
  |- Workflow engine (state machine, step rendering)
  |- Workflow definitions (buying a house, fixing credit, etc.)
  |- Complaint filing flow (draft, submit, track)

Phase 6: Polish & Integration
  |- Misbehavior -> complaint pipeline (detection triggers advocacy)
  |- Product recommendations with complaint data
  |- Onboarding flow (checkup -> issues -> next steps)
```

**Ordering rationale:**
- Data Layer and Auth are prerequisites for everything.
- CFPB Data Service (Tier 1) is quick to build and immediately useful for the AI agent later.
- Plaid comes before Intelligence because detection and scoring need transaction data.
- AI Agent comes after Intelligence because the agent's tools call detection and scoring services.
- Workflows come late because they're the most complex UI and benefit from all prior services being available.
- The onboarding flow comes last because it orchestrates all other features into a cohesive first-run experience.

## Key Architecture Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Embedding storage | pgvector in Neon Postgres | Avoids separate vector DB service, sufficient for <100K documents, co-located with relational data |
| Background jobs | Vercel Cron + QStash (or Inngest) | Serverless-friendly, no always-on workers needed for v1 |
| Plaid token encryption | Application-level AES-256-GCM | Defense in depth beyond DB-level encryption, keys in env vars |
| CFPB data strategy | Tiered (live API + batch ingest) | Avoids copying 14M complaints; only ingest what needs embeddings |
| AI tool architecture | Vercel AI SDK v6 tool() definitions | Structured, typed, streaming-compatible, matches existing stack decision |
| Workflow persistence | JSON state in Postgres | Simple, queryable, no separate state management service needed |
| Feature communication | Via shared services, never direct imports | Enforces modular architecture from MEMORY.md |

## Sources

- Plaid API documentation (plaid.com/docs) -- training data, MEDIUM confidence
- CFPB API documentation (consumerfinance.gov) -- training data, MEDIUM confidence
- Vercel AI SDK v6 patterns -- from project MEMORY.md, HIGH confidence on API surface
- Next.js App Router patterns -- training data, HIGH confidence (well-established)
- pgvector for Postgres -- training data, HIGH confidence (mature extension)
- Drizzle ORM patterns -- training data, MEDIUM confidence

**Note:** Web verification tools were unavailable during this research. All Plaid API specifics (transactionsSync cursor behavior, Link token flow, webhook payloads) and CFPB API specifics (exact endpoints, rate limits, response schemas) should be verified against current official documentation during implementation.
