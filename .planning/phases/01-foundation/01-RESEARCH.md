# Phase 1: Foundation - Research

**Researched:** 2026-03-15
**Domain:** Authentication, CFPB Data Pipeline, Design System, Database Infrastructure
**Confidence:** HIGH

## Summary

Phase 1 establishes the entire foundation for FinAlly: OAuth authentication with Auth.js v5, encrypted Neon Postgres database via Drizzle ORM, a 6-source CFPB data pipeline, pgvector-powered RAG for Ask CFPB articles, and a shadcn/ui design system with dark mode. This is a greenfield Next.js 14+ App Router project deployed on Vercel.

The core technical challenge is breadth: auth, encryption, six data ingestion pipelines, embeddings, design system, and cron jobs all need to work together from day one. The CFPB APIs are public and unauthenticated, which simplifies data access. Auth.js v5 with the Drizzle adapter provides a clean OAuth + database session path. pgvector on Neon handles embeddings natively without external vector stores.

**Primary recommendation:** Use Auth.js v5 (next-auth@beta) with Drizzle adapter for auth, Neon Postgres with pgvector for all data storage including embeddings, shadcn/ui with next-themes for the design system, and Vercel cron jobs for weekly data refresh.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Google/Apple OAuth buttons only -- no email/password forms
- MFA: Required when user connects Plaid (Phase 3), not forced on initial signup. Use authenticator app (TOTP), not SMS
- Sessions: 30-day persistence. Re-authenticate for sensitive actions
- Trust signals: CFPB data sourcing prominently shown, security badges, transparent data access panel, Plaid Link trust messaging
- "Powered by CFPB public data" prominently throughout
- Complaint database: Hybrid -- live API for searches, batch ingest aggregate stats for company scores and trend dashboards
- Ask CFPB articles: RAG with embeddings (pgvector) + source links for verification
- Credit card agreements + well-being survey: Batch ingest now
- HMDA mortgage data + nonbank registry: Batch ingest
- Refresh frequency: Weekly automated cron job for batch-ingested data
- Visual vibe: Mercury/Brex fintech-polished -- clean whites, subtle gradients, professional but warm
- Color palette: Own brand -- deep blue/teal that says "advocacy" without copying CFPB
- Typography: System fonts (Inter/SF Pro), generous whitespace. Like Linear
- Dark mode: Support from day one -- system preference detection + toggle
- Layout: Uncluttered dashboards, clear visual hierarchy, trust signals
- Financial data formatting: Currency with proper symbols, percentages with decimals, dates unambiguous
- Landing page: "Try before signup" -- company report card or well-being quiz without signing up
- Primary CTA: "Check your financial well-being"
- After signup: Straight into financial checkup (well-being assessment)
- Features without account: Company report cards, well-being quiz, Ask CFPB search

### Claude's Discretion
- Exact component library structure (shadcn/ui customization)
- Database schema details for CFPB data storage
- Cron job implementation details (Vercel cron vs. external)
- Exact embedding model and chunking strategy for Ask CFPB RAG
- Loading states, error boundaries, empty state designs

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| AUTH-01 | User can sign up and log in via Google or Apple OAuth | Auth.js v5 with Google + Apple providers, Drizzle adapter |
| AUTH-02 | User can enable multi-factor authentication | TOTP library (otpauth), schema for MFA secrets, UI for QR code setup. Scaffold in Phase 1, enforce in Phase 3 |
| AUTH-03 | All financial data encrypted at rest using AES-256-GCM | Node.js crypto module, application-level encryption helpers, encrypted columns in Drizzle schema |
| AUTH-04 | All data transmitted over TLS 1.3 | Vercel enforces HTTPS by default; configure strict CSP and HSTS headers |
| AUTH-05 | Plaid access tokens encrypted with app-level encryption, never logged/sent to client | Encryption utility from AUTH-03 applied to Plaid token storage schema (used in Phase 3) |
| DATA-01 | System ingests and indexes Ask CFPB articles for RAG retrieval | Fetch from Ask CFPB JSON API, chunk text, generate embeddings, store in pgvector |
| DATA-02 | System queries CFPB Consumer Complaint Database via live API | CFPB complaint search API client with typed response, aggregation support |
| DATA-03 | System ingests HMDA mortgage disclosure data | HMDA Data Browser API (CSV download + JSON aggregations) |
| DATA-04 | System ingests credit card agreement terms | Scrape/download from CFPB credit card agreements pages, parse and store |
| DATA-05 | System ingests CFPB Financial Well-Being Survey data | Download survey microdata, store national benchmark distributions |
| DATA-06 | System ingests nonbank registry data | Download from CFPB nonbank registry, parse and store |
| DESIGN-01 | Clean, professional design language prioritizing clarity and trust | shadcn/ui + Tailwind, Mercury/Brex-inspired theme tokens |
| DESIGN-02 | Uncluttered dashboards with clear visual hierarchy and trust signals | Layout components, dashboard shell, trust signal components |
| DESIGN-03 | Mobile-responsive design | Tailwind responsive utilities, mobile-first approach |
| DESIGN-04 | Financial data displays with clear formatting | Currency/percentage/date formatter utilities |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next | 14.x or 15.x | App Router framework | Project spec, Vercel deployment |
| next-auth | 5.x (beta) | Authentication | Auth.js v5 is the standard for Next.js OAuth; Drizzle adapter available |
| drizzle-orm | latest | Type-safe ORM | Project spec; excellent DX, schema-as-code |
| @neondatabase/serverless | latest | Neon Postgres driver | Neon's HTTP driver for serverless environments |
| @auth/drizzle-adapter | latest | Auth.js DB adapter | Official adapter, generates auth tables |
| tailwindcss | 3.x or 4.x | Utility CSS | Project spec (with shadcn/ui) |
| shadcn/ui | latest (CLI) | Component library | Project spec; accessible, composable, themeable |
| next-themes | latest | Dark mode | Standard pairing with shadcn/ui for theme switching |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| drizzle-kit | latest | Migration tooling | Schema changes, `drizzle-kit push` or `drizzle-kit generate/migrate` |
| otpauth | latest | TOTP generation/verification | MFA setup -- generating secrets, verifying codes |
| qrcode | latest | QR code generation | MFA setup -- display TOTP QR code for authenticator apps |
| pgvector (SQL extension) | 0.7+ | Vector similarity search | Ask CFPB RAG embeddings stored and queried in Neon |
| @ai-sdk/openai or similar | latest | Embedding generation | Generate text embeddings for Ask CFPB articles |
| zod | latest | Schema validation | API input validation, form validation, type inference |
| date-fns | latest | Date formatting | Financial data date display |
| lucide-react | latest | Icons | Standard with shadcn/ui |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Auth.js v5 | Clerk, Supabase Auth | Auth.js is free, self-hosted, no vendor lock-in. Clerk adds cost. Auth.js already has Drizzle adapter |
| pgvector (in Neon) | Pinecone, Weaviate | pgvector keeps everything in one database. No external vector store to manage. Neon supports it natively |
| otpauth | speakeasy | speakeasy is unmaintained since 2019. otpauth is actively maintained, TypeScript-native |
| Vercel Cron | External cron (cron-job.org, AWS) | Vercel cron is integrated, no external service. Pro plan needed for sub-daily frequency |

**Installation:**
```bash
# Core
npx create-next-app@latest finally --typescript --tailwind --eslint --app --src-dir
cd finally
npm install next-auth@beta @auth/drizzle-adapter drizzle-orm @neondatabase/serverless

# UI
npx shadcn@latest init
npm install next-themes lucide-react

# Data & Validation
npm install zod date-fns

# MFA (scaffold)
npm install otpauth qrcode
npm install -D @types/qrcode

# Dev tooling
npm install -D drizzle-kit tsx
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── app/                          # Routing only -- thin wrappers
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts  # Auth.js route handler
│   │   └── cron/
│   │       └── refresh-data/route.ts    # Weekly cron endpoint
│   ├── (public)/                 # Unauthenticated routes
│   │   ├── page.tsx              # Landing page
│   │   └── lookup/[company]/page.tsx
│   ├── (auth)/                   # Authenticated routes
│   │   ├── dashboard/page.tsx
│   │   └── settings/page.tsx
│   └── layout.tsx
├── features/                     # Self-contained feature modules
│   ├── auth/
│   │   ├── components/           # SignInButton, MFASetup, etc.
│   │   ├── lib/                  # auth config, encryption helpers
│   │   └── actions/              # server actions for auth flows
│   ├── data-pipeline/
│   │   ├── sources/              # One module per CFPB source
│   │   │   ├── complaints.ts     # Live API client
│   │   │   ├── ask-cfpb.ts       # Fetcher + embeddings
│   │   │   ├── hmda.ts           # HMDA ingestion
│   │   │   ├── credit-cards.ts   # Agreement scraper
│   │   │   ├── well-being.ts     # Survey data loader
│   │   │   └── nonbank.ts        # Registry loader
│   │   ├── lib/
│   │   │   ├── embeddings.ts     # Embedding generation
│   │   │   └── ingest.ts         # Shared ingestion utilities
│   │   └── actions/              # Server actions for data access
│   └── design-system/
│       ├── components/           # App-level composed components
│       ├── lib/
│       │   └── formatters.ts     # Currency, %, date formatting
│       └── theme/                # Theme tokens, colors
├── shared/
│   ├── db/
│   │   ├── index.ts              # Drizzle client export
│   │   ├── schema/               # All Drizzle schemas
│   │   │   ├── auth.ts           # Auth tables (users, accounts, sessions)
│   │   │   ├── cfpb.ts           # CFPB data tables
│   │   │   └── embeddings.ts     # pgvector embedding tables
│   │   └── migrations/           # Generated migrations
│   ├── lib/
│   │   ├── encryption.ts         # AES-256-GCM encrypt/decrypt
│   │   └── cfpb-client.ts        # Base CFPB API client
│   └── components/
│       └── ui/                   # shadcn/ui generated components
└── middleware.ts (or proxy.ts)   # Auth session management
```

### Pattern 1: Auth.js v5 with Drizzle Adapter
**What:** Auth.js handles OAuth flow, session management, and user persistence via Drizzle adapter
**When to use:** All authentication flows

```typescript
// src/features/auth/lib/auth.ts
import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import Apple from "next-auth/providers/apple"
import { DrizzleAdapter } from "@auth/drizzle-adapter"
import { db } from "@/shared/db"
import { users, accounts, sessions } from "@/shared/db/schema/auth"

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db, {
    usersTable: users,
    accountsTable: accounts,
    sessionsTable: sessions,
  }),
  providers: [Google, Apple],
  session: {
    strategy: "database",  // DB sessions for 30-day persistence
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/login",
  },
})
```

```typescript
// src/app/api/auth/[...nextauth]/route.ts
import { handlers } from "@/features/auth/lib/auth"
export const { GET, POST } = handlers
```

### Pattern 2: Application-Level Encryption (AES-256-GCM)
**What:** Encrypt sensitive fields before storing, decrypt on read
**When to use:** Financial data, Plaid tokens, any PII

```typescript
// src/shared/lib/encryption.ts
import { createCipheriv, createDecipheriv, randomBytes } from "crypto"

const ALGORITHM = "aes-256-gcm"
const KEY = Buffer.from(process.env.ENCRYPTION_KEY!, "hex") // 32 bytes

export function encrypt(plaintext: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv(ALGORITHM, KEY, iv)
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()])
  const authTag = cipher.getAuthTag()
  // Format: iv:authTag:ciphertext (all base64)
  return `${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`
}

export function decrypt(ciphertext: string): string {
  const [ivB64, authTagB64, encryptedB64] = ciphertext.split(":")
  const iv = Buffer.from(ivB64, "base64")
  const authTag = Buffer.from(authTagB64, "base64")
  const encrypted = Buffer.from(encryptedB64, "base64")
  const decipher = createDecipheriv(ALGORITHM, KEY, iv)
  decipher.setAuthTag(authTag)
  return decipher.update(encrypted) + decipher.final("utf8")
}
```

### Pattern 3: CFPB Complaint API Client (Live Queries)
**What:** Typed client for the CFPB Consumer Complaint Database search API
**When to use:** Real-time complaint searches, company lookups

```typescript
// src/shared/lib/cfpb-client.ts
const COMPLAINTS_BASE = "https://www.consumerfinance.gov/data-research/consumer-complaints/search/api/v1/"

interface ComplaintSearchParams {
  search_term?: string
  company?: string
  product?: string
  state?: string
  date_received_min?: string
  date_received_max?: string
  size?: number
  frm?: number  // pagination offset
  sort?: string
  no_aggs?: boolean
}

export async function searchComplaints(params: ComplaintSearchParams) {
  const url = new URL(COMPLAINTS_BASE)
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined) url.searchParams.set(key, String(val))
  })
  const res = await fetch(url.toString(), { next: { revalidate: 300 } })
  if (!res.ok) throw new Error(`CFPB API error: ${res.status}`)
  return res.json()
}
```

### Pattern 4: Ask CFPB RAG Pipeline
**What:** Fetch articles, chunk, embed, store in pgvector for retrieval
**When to use:** DATA-01 -- Ask CFPB article ingestion

```typescript
// src/features/data-pipeline/sources/ask-cfpb.ts
const ASK_CFPB_BASE = "https://www.consumerfinance.gov/ask-cfpb/search/json/"

export async function fetchAskCfpbArticles(query: string) {
  const res = await fetch(`${ASK_CFPB_BASE}?q=${encodeURIComponent(query)}`)
  return res.json() // { query, results: [{ question, url, text, preview }] }
}

// For RAG: fetch all articles by topic categories, chunk text,
// generate embeddings, store in pgvector table
```

### Pattern 5: Vercel Cron for Weekly Data Refresh
**What:** Vercel cron triggers a serverless function to refresh batch-ingested data
**When to use:** Weekly refresh of CFPB datasets

```json
// vercel.json
{
  "crons": [
    {
      "path": "/api/cron/refresh-data",
      "schedule": "0 2 * * 0"
    }
  ]
}
```

```typescript
// src/app/api/cron/refresh-data/route.ts
import { NextRequest } from "next/server"

export async function GET(request: NextRequest) {
  // Verify request is from Vercel cron
  const authHeader = request.headers.get("authorization")
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 })
  }
  // Run ingestion for all batch sources
  // ...
  return Response.json({ success: true })
}
```

### Anti-Patterns to Avoid
- **Importing between features:** Features must ONLY import from `shared/`. Never `features/auth` importing from `features/data-pipeline`
- **Storing encryption keys in .env.local only:** Use Vercel environment variables for production; .env.local for development only
- **Using JWT sessions with 30-day expiry:** Database sessions are more secure for long-lived sessions -- allows server-side revocation
- **Fetching CFPB API on every page load:** Use Next.js caching (revalidate) and store aggregated data in DB for dashboards
- **Embedding entire articles:** Chunk Ask CFPB articles into 500-1000 token segments for better retrieval quality

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| OAuth flow | Custom OAuth implementation | Auth.js v5 with providers | CSRF, state, PKCE, token refresh all handled |
| Session management | Custom cookie/JWT sessions | Auth.js database sessions | Secure, revocable, handles edge cases |
| TOTP generation | Custom HMAC-based OTP | `otpauth` library | RFC 6238 compliance, QR URI generation |
| QR code rendering | Canvas-based QR | `qrcode` library | Error correction, multiple output formats |
| Encryption | Custom cipher wrapper | Node.js `crypto` with AES-256-GCM | IV management, auth tag verification, constant-time comparison |
| Component primitives | Custom buttons, dialogs, inputs | shadcn/ui (Radix UI primitives) | Accessibility (ARIA), keyboard nav, focus management |
| Dark mode | Custom CSS class toggling | next-themes | SSR-safe, no flash, localStorage sync, system preference |
| Date/currency formatting | String concatenation | Intl.NumberFormat / date-fns | Locale-aware, edge cases (negative currency, large numbers) |

**Key insight:** Every item above has subtle edge cases that consume days of debugging. OAuth alone has CSRF protection, state parameter validation, token refresh timing, and provider-specific quirks (Apple requires a server-side secret that expires yearly).

## Common Pitfalls

### Pitfall 1: Apple OAuth Secret Expiration
**What goes wrong:** Apple OAuth client secrets expire after 6 months. App stops accepting Apple sign-ins silently.
**Why it happens:** Apple uses JWT-based client secrets with expiry, unlike Google's permanent client secret.
**How to avoid:** Set a calendar reminder. Document the renewal process. Consider auto-generating the secret from the Apple private key on each deployment.
**Warning signs:** Users report "Sign in with Apple" failing; error logs show invalid_client.

### Pitfall 2: Auth.js v5 Breaking Changes from v4
**What goes wrong:** Following v4 tutorials leads to wrong API surface.
**Why it happens:** Auth.js v5 is still in beta; most tutorials online are for v4 (NextAuth.js 4.x).
**How to avoid:** Use ONLY authjs.dev docs. Key differences: single `auth.ts` config file exports `{ handlers, auth, signIn, signOut }`. Route handler at `app/api/auth/[...nextauth]/route.ts`. Session checking via `auth()` function.
**Warning signs:** Importing from `next-auth/react` for server components, using `getServerSession()` (v4 pattern).

### Pitfall 3: pgvector Dimension Mismatch
**What goes wrong:** Inserting embeddings with wrong dimension count causes hard errors.
**Why it happens:** Different embedding models produce different dimensions (OpenAI text-embedding-3-small = 1536, text-embedding-3-large = 3072).
**How to avoid:** Define vector column with explicit dimension matching your chosen model: `VECTOR(1536)`. Test with actual embeddings before building the full pipeline.
**Warning signs:** SQL errors on insert about vector dimension.

### Pitfall 4: CFPB API Returns Empty for Exact Company Names
**What goes wrong:** Searching `company=Bank of America` returns 0 results but `search_term=bank of america` works.
**Why it happens:** The `company` filter requires exact legal entity name (e.g., "BANK OF AMERICA, NATIONAL ASSOCIATION"). The `search_term` parameter does full-text search.
**How to avoid:** Use `search_term` for user-facing searches. Use the `_suggest_company` endpoint for company name autocomplete. Store canonical company names from aggregation buckets.
**Warning signs:** Zero results for well-known companies.

### Pitfall 5: Neon Cold Start on Free Tier
**What goes wrong:** First database query after idle period takes 3-5 seconds.
**Why it happens:** Neon suspends compute after 5 minutes of inactivity on free tier.
**How to avoid:** Use Neon's "Always On" compute (Pro plan) for production. For development, accept the cold start. Use connection pooling.
**Warning signs:** Intermittent slow first-request times.

### Pitfall 6: Vercel Cron on Hobby Plan -- Daily Only
**What goes wrong:** Deploying cron expressions for hourly/weekly runs fails on Hobby plan.
**Why it happens:** Hobby plan limits cron to once per day max, with up to 59-minute timing imprecision.
**How to avoid:** Weekly refresh is fine on Hobby (runs once a day, triggered on Sundays). For more precision, upgrade to Pro. The weekly cron `0 2 * * 0` works on Pro only; on Hobby use `0 2 * * *` (daily) and check day-of-week in code.
**Warning signs:** Deployment errors about cron frequency limits.

### Pitfall 7: HMDA Data Size
**What goes wrong:** Trying to download full HMDA dataset overwhelms serverless function memory/time.
**Why it happens:** HMDA has millions of loan records per year. CSV downloads can be gigabytes.
**How to avoid:** Use the JSON aggregation API for summary stats. Only download CSV for specific geographic areas or institutions needed. Process in batches.
**Warning signs:** Function timeouts, out-of-memory errors.

## Code Examples

### Drizzle Schema for Auth Tables
```typescript
// src/shared/db/schema/auth.ts
import { pgTable, text, timestamp, integer, primaryKey } from "drizzle-orm/pg-core"

export const users = pgTable("users", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: timestamp("email_verified", { mode: "date" }),
  image: text("image"),
  mfaSecret: text("mfa_secret"),        // Encrypted TOTP secret (nullable until MFA enabled)
  mfaEnabled: integer("mfa_enabled").default(0),
  createdAt: timestamp("created_at").defaultNow(),
})

export const accounts = pgTable("accounts", {
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  provider: text("provider").notNull(),
  providerAccountId: text("provider_account_id").notNull(),
  refresh_token: text("refresh_token"),
  access_token: text("access_token"),
  expires_at: integer("expires_at"),
  token_type: text("token_type"),
  scope: text("scope"),
  id_token: text("id_token"),
}, (table) => [
  primaryKey({ columns: [table.provider, table.providerAccountId] }),
])

export const sessions = pgTable("sessions", {
  sessionToken: text("session_token").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
})
```

### Drizzle Schema for CFPB Data
```typescript
// src/shared/db/schema/cfpb.ts
import { pgTable, text, timestamp, integer, real, jsonb, index } from "drizzle-orm/pg-core"

export const askCfpbArticles = pgTable("ask_cfpb_articles", {
  id: text("id").primaryKey(),
  question: text("question").notNull(),
  url: text("url").notNull(),
  fullText: text("full_text").notNull(),
  preview: text("preview"),
  category: text("category"),
  lastIngested: timestamp("last_ingested").defaultNow(),
})

export const companyStats = pgTable("company_stats", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  companyName: text("company_name").notNull(),
  totalComplaints: integer("total_complaints").notNull(),
  timelyResponseRate: real("timely_response_rate"),
  disputeRate: real("dispute_rate"),
  topProducts: jsonb("top_products"),
  topIssues: jsonb("top_issues"),
  responseBreakdown: jsonb("response_breakdown"),
  lastUpdated: timestamp("last_updated").defaultNow(),
}, (table) => [
  index("company_name_idx").on(table.companyName),
])

export const hmdaData = pgTable("hmda_data", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  year: integer("year").notNull(),
  state: text("state"),
  msamd: text("msamd"),
  loanPurpose: text("loan_purpose"),
  loanType: text("loan_type"),
  aggregationData: jsonb("aggregation_data"),
  lastIngested: timestamp("last_ingested").defaultNow(),
})

export const creditCardAgreements = pgTable("credit_card_agreements", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  issuer: text("issuer").notNull(),
  cardName: text("card_name"),
  agreementUrl: text("agreement_url"),
  terms: jsonb("terms"), // APR, fees, rewards parsed
  lastIngested: timestamp("last_ingested").defaultNow(),
})

export const wellBeingSurvey = pgTable("well_being_survey", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  ageGroup: text("age_group"),
  incomeLevel: text("income_level"),
  educationLevel: text("education_level"),
  scoreMean: real("score_mean"),
  scoreMedian: real("score_median"),
  scoreDistribution: jsonb("score_distribution"),
  sampleSize: integer("sample_size"),
})

export const nonbankRegistry = pgTable("nonbank_registry", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  entityName: text("entity_name").notNull(),
  orderType: text("order_type"),
  actionDate: timestamp("action_date"),
  description: text("description"),
  documentUrl: text("document_url"),
  lastIngested: timestamp("last_ingested").defaultNow(),
})
```

### Drizzle Schema for Embeddings (pgvector)
```typescript
// src/shared/db/schema/embeddings.ts
import { pgTable, text, integer, index, timestamp } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

// NOTE: Drizzle does not have native pgvector column type.
// Use customType or raw SQL for the vector column.
import { customType } from "drizzle-orm/pg-core"

const vector = customType<{ data: number[]; dpiverType: string }>({
  dataType() {
    return "vector(1536)"
  },
  toDriver(value: number[]) {
    return `[${value.join(",")}]`
  },
})

export const askCfpbEmbeddings = pgTable("ask_cfpb_embeddings", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  articleId: text("article_id").notNull(),
  chunkIndex: integer("chunk_index").notNull(),
  chunkText: text("chunk_text").notNull(),
  embedding: vector("embedding").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("article_id_idx").on(table.articleId),
  // HNSW index created via raw SQL migration:
  // CREATE INDEX ON ask_cfpb_embeddings USING hnsw (embedding vector_cosine_ops);
])
```

### Financial Data Formatters
```typescript
// src/features/design-system/lib/formatters.ts
export function formatCurrency(amount: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatPercent(value: number, decimals = 1): string {
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value / 100)
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value)
}

export function formatDate(date: Date | string): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(date))
}
```

### Theme Configuration
```typescript
// tailwind.config.ts (excerpt)
// Mercury/Brex-inspired deep blue/teal palette
const config = {
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f0f9ff",
          100: "#e0f2fe",
          200: "#bae6fd",
          300: "#7dd3fc",
          400: "#38bdf8",
          500: "#0ea5e9",   // Primary teal-blue
          600: "#0284c7",
          700: "#0369a1",
          800: "#075985",
          900: "#0c4a6e",
          950: "#082f49",
        },
        trust: {
          green: "#10b981",  // Success/positive signals
          amber: "#f59e0b",  // Warnings
          red: "#ef4444",    // Alerts/issues
        },
      },
      fontFamily: {
        sans: ["Inter", "SF Pro Display", "system-ui", "sans-serif"],
      },
    },
  },
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| NextAuth.js v4 (`next-auth`) | Auth.js v5 (`next-auth@beta`) | 2024 | New config pattern, single auth.ts, Drizzle adapter built-in |
| `getServerSession()` | `auth()` function | Auth.js v5 | Simpler API, works in server components directly |
| Separate vector DB (Pinecone) | pgvector in Postgres | pgvector 0.5+ / 2023 | No extra service, SQL-native similarity search |
| `middleware.ts` for auth | `proxy.ts` for session refresh | Next.js 16 | Renamed file; middleware still works in Next.js 14/15 |
| Manual shadcn component copy | `npx shadcn@latest add` CLI | 2024 | Streamlined component installation |

**Deprecated/outdated:**
- `next-auth` v4 patterns (getServerSession, [...nextauth].ts in pages/api): Use v5 auth.ts pattern
- `speakeasy` for TOTP: Unmaintained since 2019, use `otpauth`
- External vector databases for small-medium RAG: pgvector in Neon handles this natively

## Open Questions

1. **Embedding Model Choice**
   - What we know: OpenAI text-embedding-3-small (1536 dims) is cost-effective and widely used. text-embedding-3-large (3072 dims) is higher quality.
   - What's unclear: Whether to use OpenAI embeddings or another provider (Anthropic does not offer embeddings). Cost implications for ~1000+ Ask CFPB articles.
   - Recommendation: Use OpenAI text-embedding-3-small (1536 dims). Cost is minimal for ~1000 articles. Can upgrade dimensions later with pgvector schema change.

2. **Ask CFPB Article Corpus Size**
   - What we know: The JSON API returns ~30 results per query. There's no documented pagination or full-corpus download endpoint.
   - What's unclear: Total number of Ask CFPB articles; whether there's a bulk download or sitemap.
   - Recommendation: Crawl by category/topic keywords to build corpus. Check for sitemap at consumerfinance.gov. Alternatively, use the CFPB GitHub repos for raw content.

3. **Credit Card Agreements Data Source**
   - What we know: No public API; data must be scraped from CFPB web pages or downloaded from bulk data files.
   - What's unclear: Exact format of bulk data; how frequently agreements change.
   - Recommendation: Check https://www.consumerfinance.gov/credit-cards/agreements/ for downloadable data. May need HTML parsing.

4. **Nonbank Registry Data Format**
   - What we know: CFPB publishes a nonbank registry of enforcement actions.
   - What's unclear: Whether there's a machine-readable download (CSV/JSON) or only web pages.
   - Recommendation: Investigate https://www.consumerfinance.gov/enforcement/actions/ for structured data downloads.

5. **Vercel Plan Requirements**
   - What we know: Hobby plan limits cron to daily. Pro plan allows per-minute cron. Weekly refresh needs Pro for precise scheduling.
   - What's unclear: Whether the project will use Hobby or Pro plan.
   - Recommendation: Design for Hobby compatibility (daily cron with day-of-week check in code). Upgrade to Pro when ready for production.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest (latest) + React Testing Library |
| Config file | `vitest.config.ts` -- Wave 0 |
| Quick run command | `npx vitest run --reporter=verbose` |
| Full suite command | `npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| AUTH-01 | Google/Apple OAuth sign-in flow | integration | `npx vitest run tests/auth/oauth.test.ts -t "oauth"` | Wave 0 |
| AUTH-02 | MFA TOTP setup and verification | unit | `npx vitest run tests/auth/mfa.test.ts` | Wave 0 |
| AUTH-03 | AES-256-GCM encrypt/decrypt roundtrip | unit | `npx vitest run tests/shared/encryption.test.ts` | Wave 0 |
| AUTH-04 | TLS/security headers configured | integration | `npx vitest run tests/auth/security-headers.test.ts` | Wave 0 |
| AUTH-05 | Plaid token encryption (schema scaffold) | unit | `npx vitest run tests/shared/encryption.test.ts -t "plaid"` | Wave 0 |
| DATA-01 | Ask CFPB fetch + embedding + retrieval | integration | `npx vitest run tests/data-pipeline/ask-cfpb.test.ts` | Wave 0 |
| DATA-02 | Complaint API client typed responses | unit | `npx vitest run tests/data-pipeline/complaints.test.ts` | Wave 0 |
| DATA-03 | HMDA data ingestion | integration | `npx vitest run tests/data-pipeline/hmda.test.ts` | Wave 0 |
| DATA-04 | Credit card agreement parsing | unit | `npx vitest run tests/data-pipeline/credit-cards.test.ts` | Wave 0 |
| DATA-05 | Well-being survey data loading | unit | `npx vitest run tests/data-pipeline/well-being.test.ts` | Wave 0 |
| DATA-06 | Nonbank registry ingestion | unit | `npx vitest run tests/data-pipeline/nonbank.test.ts` | Wave 0 |
| DESIGN-01 | Design tokens render correctly | smoke | `npx vitest run tests/design/theme.test.ts` | Wave 0 |
| DESIGN-02 | Dashboard shell renders, no visual regression | smoke | `npx vitest run tests/design/layout.test.ts` | Wave 0 |
| DESIGN-03 | Mobile viewport renders correctly | smoke | `npx vitest run tests/design/responsive.test.ts` | Wave 0 |
| DESIGN-04 | Financial formatters produce correct output | unit | `npx vitest run tests/design/formatters.test.ts` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --reporter=verbose`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `vitest.config.ts` -- Vitest configuration with path aliases
- [ ] `tests/auth/oauth.test.ts` -- OAuth flow mocks
- [ ] `tests/auth/mfa.test.ts` -- TOTP generation/verification
- [ ] `tests/shared/encryption.test.ts` -- AES-256-GCM roundtrip
- [ ] `tests/data-pipeline/complaints.test.ts` -- CFPB API client
- [ ] `tests/data-pipeline/ask-cfpb.test.ts` -- Article fetch + embed
- [ ] `tests/design/formatters.test.ts` -- Currency/percent/date formatting
- [ ] Framework install: `npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom`

## Sources

### Primary (HIGH confidence)
- Auth.js v5 official docs (authjs.dev) -- installation, Google/Apple providers, Drizzle adapter, session management
- Drizzle ORM official docs (orm.drizzle.team) -- Neon setup, PostgreSQL column types, schema patterns
- Neon pgvector docs (neon.com/docs/extensions/pgvector) -- vector types, indexing, configuration
- Vercel Cron Jobs docs (vercel.com/docs/cron-jobs) -- configuration, limits, pricing by plan
- shadcn/ui docs (ui.shadcn.com) -- Next.js installation, dark mode, component patterns

### Secondary (MEDIUM confidence)
- CFPB Consumer Complaint API -- response structure verified via live API calls; query parameters partially documented
- Ask CFPB JSON API -- response structure verified via live call; no official documentation found
- HMDA Data Browser API (ffiec.cfpb.gov) -- endpoints and parameters documented

### Tertiary (LOW confidence)
- Credit card agreements data source format -- needs investigation; no API confirmed
- Nonbank registry data format -- needs investigation; structured download not confirmed
- Ask CFPB total corpus size -- could not determine full article count

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries verified via official docs, well-established ecosystem
- Architecture: HIGH -- follows project memory conventions (features/shared/app pattern), Auth.js + Drizzle well-documented
- CFPB data pipeline: MEDIUM -- live API verified, but Ask CFPB corpus discovery and credit card/nonbank data formats need investigation during implementation
- Pitfalls: HIGH -- based on official documentation limitations and verified API behavior
- Design system: HIGH -- shadcn/ui + next-themes is the standard pattern

**Research date:** 2026-03-15
**Valid until:** 2026-04-15 (stable stack, Auth.js v5 beta may advance)
