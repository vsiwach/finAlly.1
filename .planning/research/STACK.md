# Technology Stack

**Project:** FinAlly (Consumer Finance AI Advocacy Agent)
**Researched:** 2026-03-15
**Overall confidence:** MEDIUM (WebSearch/WebFetch unavailable; versions based on project memory + training data through May 2025. Verify versions before installing.)

## Recommended Stack

The project memory already specifies key decisions: Next.js 14+ (App Router), Tailwind + shadcn/ui, Vercel AI SDK v6, Anthropic Claude, Drizzle ORM, Neon Postgres, Vercel deployment. This document validates those choices, fills gaps (auth, Plaid, data pipeline), and provides rationale.

### Core Framework

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Next.js | 15.x (App Router) | Web framework | Server Components for secure API key handling, Server Actions for form submissions (complaint filing), streaming support for AI responses, middleware for auth guards. App Router is the canonical path forward. Project memory says "14+" but 15 is stable and recommended. | MEDIUM |
| TypeScript | 5.x | Type safety | Financial data demands strict typing. Plaid SDK, Drizzle, and AI SDK all have first-class TS support. Non-negotiable for fintech. | HIGH |
| React | 19.x | UI library | Ships with Next.js 15. Server Components reduce client bundle. Suspense boundaries for streaming AI responses. | MEDIUM |

### AI / LLM Integration

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Vercel AI SDK | v6 (package: `ai`) | LLM orchestration | First-class Next.js integration. Tool calling for structured workflows (complaint filing, Plaid queries, CFPB lookups). Streaming built-in. Provider-agnostic but excellent Anthropic support. **v6 has breaking changes from v4** -- see project memory for API differences. | HIGH |
| `@ai-sdk/anthropic` | latest | Anthropic provider | Claude as primary model. Best reasoning for financial analysis and consumer advocacy tone. | HIGH |
| `ai` + `tool()` | v6 | Agentic workflows | Tool definitions with `inputSchema` (Zod). `stepCountIs()` for multi-step agent loops. Guided workflows (house buying, credit repair) map to multi-tool agent flows. | HIGH |

**AI SDK v6 Critical Notes (from project memory):**
- `useChat()` returns `sendMessage` (NOT `handleSubmit`/`append`), `status` (NOT `isLoading`)
- No `input`/`handleInputChange` -- manage input state with `useState`
- `tool()` uses `inputSchema` (NOT `parameters`)
- `streamText()` uses `stopWhen: stepCountIs(3)` (NOT `maxSteps: 3`)
- `result.toUIMessageStreamResponse()` (NOT `toDataStreamResponse`)

### Database

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Neon Postgres | - (managed) | Primary database | Serverless Postgres with branching for dev/preview. Scales to zero (cost-effective for early stage). Native Postgres = full SQL power for financial queries, aggregations, and CFPB data analysis. pgvector extension available if RAG needed later. | HIGH |
| Drizzle ORM | 0.36+ | Database toolkit | Type-safe SQL queries, not a heavy abstraction. Generates migrations. Excellent Neon/Postgres support. Lighter than Prisma, faster cold starts on serverless. Schema-as-code keeps financial data models version-controlled. | MEDIUM |
| `drizzle-kit` | latest | Migrations | Schema push and migration generation. | MEDIUM |

### Financial Data Integration

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| `plaid-node` | 28.x+ | Plaid SDK | Official Node SDK. Handles Link token creation, item access, transaction sync, account balance retrieval. TypeScript types included. | MEDIUM |
| `react-plaid-link` | 3.x+ | Plaid Link UI | Official React component for Plaid Link flow. Handles the OAuth redirect flow, institution selection, and credential entry in a secure iframe. | MEDIUM |

**Plaid Architecture Notes:**
- Server-side only: `plaid-node` must NEVER be imported in client code (contains API secrets)
- Token flow: Create link token (server) -> Open Plaid Link (client) -> Exchange public token for access token (server) -> Store access token encrypted
- Use Plaid Sandbox for development, Development environment for testing with real banks
- Transaction Sync API (`/transactions/sync`) is preferred over `/transactions/get` -- incremental updates, cursor-based

### Authentication

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Auth.js (NextAuth v5) | 5.x (`next-auth@5`) | Authentication | De facto standard for Next.js auth. Supports email/password (credentials), OAuth (Google, GitHub), magic links. App Router native. Session management via JWT or database sessions. | MEDIUM |
| `@auth/drizzle-adapter` | latest | DB session storage | Database-backed sessions (more secure than JWT for fintech). Links auth to existing Drizzle/Neon setup. Stores sessions, accounts, users in Postgres. | MEDIUM |

**Auth Architecture Decision:**
- Use **database sessions** (not JWT) because financial data access tokens must be revocable
- Email + password as primary auth (users expect it for financial apps)
- Add Google OAuth as secondary (convenience)
- Magic link email as password recovery
- Consider adding passkeys in a later phase (WebAuthn via Auth.js)
- All Plaid access tokens stored encrypted, linked to user sessions

### UI Layer

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Tailwind CSS | 4.x | Styling | Utility-first, excellent DX, no runtime CSS. v4 has significant performance improvements. | MEDIUM |
| shadcn/ui | latest | Component library | Not a dependency -- copies components into your codebase. Full control, accessible by default (Radix primitives). Financial dashboards need data tables, forms, dialogs, charts -- shadcn has all of these. | HIGH |
| Recharts or shadcn Charts | latest | Data visualization | Financial well-being scores, complaint trends, fee analysis charts. shadcn/ui has a charts component built on Recharts. | MEDIUM |
| `sonner` | latest | Toast notifications | Lightweight toast library, integrates with shadcn. For async feedback (complaint submitted, Plaid connected, etc.). | HIGH |
| `nuqs` | latest | URL state management | Type-safe URL search params for Next.js App Router. Financial data filters (date ranges, categories, companies) belong in the URL for shareability and back-button support. | MEDIUM |

### Data Pipeline / CFPB Ingestion

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Node.js cron / Vercel Cron | - | Scheduled jobs | CFPB complaint DB updates daily. Cron jobs fetch incremental updates. Vercel Cron for serverless, or a simple Node script for local dev. | HIGH |
| `zod` | 3.x | Data validation | Validate CFPB API responses before DB insertion. Schema validation for all external data. Also used by AI SDK tool definitions. | HIGH |
| Custom fetch clients | - | CFPB API wrappers | Thin wrappers around `fetch()` for each CFPB endpoint. No SDK exists -- these are simple REST/JSON APIs. See project memory for base URLs. | HIGH |

**CFPB Data Pipeline Architecture:**
- Complaint DB: REST API with search/filter/aggregations. Paginate with `from`/`size`. Store in Postgres for local querying.
- Ask CFPB: JSON endpoint, ~1000 Q&A entries. Fetch all, store in Postgres, update weekly.
- HMDA: Public API at `https://ffiec.cfpb.gov/v2/data-browser/`. Large datasets -- filter server-side, store relevant aggregates only.
- Credit Card Agreements: No API. Scrape from CFPB website or use bulk download files (CSV).
- Financial Well-Being Survey: Static dataset. Download once, seed into DB.
- All ingestion runs as background jobs, not in request path.

### Security / Encryption

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Node.js `crypto` | built-in | Encryption | AES-256-GCM for encrypting Plaid access tokens at rest. No external dependency needed. | HIGH |
| Environment variables | - | Secret management | Plaid keys, Anthropic key, DB connection string. Use Vercel environment variables in production, `.env.local` in development. | HIGH |
| `helmet` or Next.js headers | - | Security headers | CSP, HSTS, X-Frame-Options. Next.js `next.config.js` headers config is sufficient -- no need for Express middleware. | HIGH |

### Deployment / Infrastructure

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| Vercel | - | Hosting | Native Next.js deployment. Edge functions for middleware (auth checks). Serverless functions for API routes. Preview deployments per PR. Cron jobs for data pipeline. | HIGH |
| Neon | - | Managed Postgres | Serverless, scales to zero, database branching for preview deployments. Free tier generous for development. | HIGH |
| Vercel Blob or AWS S3 | - | File storage | For bulk CFPB data downloads (CSV files, agreement PDFs) if needed. Vercel Blob is simpler; S3 if volume is high. | LOW |

### Dev Tooling

| Technology | Version | Purpose | Why | Confidence |
|------------|---------|---------|-----|------------|
| ESLint | 9.x (flat config) | Linting | Next.js ships with ESLint config. Flat config is the new standard. | MEDIUM |
| Prettier | 3.x | Formatting | Consistent code style across team. | HIGH |
| Vitest | 2.x | Unit testing | Fast, Vite-based, excellent TypeScript support. Better than Jest for modern stacks. | MEDIUM |
| Playwright | latest | E2E testing | Test Plaid Link flows, complaint filing, AI chat interactions. | MEDIUM |
| `drizzle-kit` | latest | DB migrations | Push schema changes, generate SQL migrations. | MEDIUM |

## Alternatives Considered

| Category | Recommended | Alternative | Why Not Alternative |
|----------|-------------|-------------|---------------------|
| Framework | Next.js 15 | Remix / SvelteKit | Next.js has best Vercel integration, largest ecosystem, AI SDK is built for it. Remix is solid but smaller ecosystem for AI tooling. |
| ORM | Drizzle | Prisma | Prisma has heavier cold starts on serverless, generates a query engine binary. Drizzle is SQL-first, lighter, faster on Vercel. |
| Database | Neon Postgres | Supabase / PlanetScale | Neon has better serverless scaling and branching. Supabase adds unnecessary BaaS overhead. PlanetScale is MySQL (Postgres better for financial queries + pgvector). |
| Auth | Auth.js v5 | Clerk / Supabase Auth | Clerk adds vendor lock-in and cost for a feature that's not complex here. Auth.js is free, open-source, fully customizable. For fintech, owning your auth layer matters. |
| AI SDK | Vercel AI SDK v6 | LangChain.js | AI SDK is lighter, better Next.js streaming integration, less abstraction overhead. LangChain adds complexity without proportional benefit for this use case. |
| CSS | Tailwind + shadcn | Material UI / Chakra UI | shadcn gives full component ownership (critical for financial UIs that need precise customization). MUI/Chakra are heavier, harder to customize deeply. |
| State | React state + nuqs | Redux / Zustand | Server Components + URL state cover most needs. Global state management is overkill. Use React Context for the few client-side needs (Plaid Link state, chat). |
| Visualization | Recharts (via shadcn) | D3 / Chart.js | Recharts is React-native, declarative, sufficient for financial dashboards. D3 is powerful but overkill. Chart.js lacks React integration quality. |
| Testing | Vitest | Jest | Vitest is faster, better ESM support, works with the Vite ecosystem that Vercel tooling aligns with. |

## What NOT to Use

| Technology | Why Not |
|------------|---------|
| LangChain.js | Over-abstracted for this use case. AI SDK v6 tool calling + streaming is sufficient. LangChain adds a large dependency tree and conceptual overhead. |
| Prisma | Serverless cold start penalty. Generates a binary query engine. Drizzle is SQL-first and lighter. |
| Firebase / Firestore | Not suitable for relational financial data. SQL queries over transaction data, joins with CFPB complaint data -- Postgres is the right choice. |
| MongoDB | Same as above. Financial data is inherently relational. |
| Redux / Zustand | Unnecessary complexity. Server Components eliminate most client state needs. URL state (nuqs) handles filters. React Context for the rest. |
| Clerk | Vendor lock-in, monthly cost, and for fintech you want to own your auth layer. Auth.js v5 is free and sufficient. |
| Express.js | Next.js API routes handle everything. Adding Express means leaving the Vercel deployment model. |
| Socket.io | AI SDK handles streaming natively via SSE. No need for WebSocket infrastructure. |
| Supabase | Adds BaaS overhead when you only need a database. Neon Postgres + Drizzle gives you exactly what you need without the extra layers. |

## Installation

```bash
# Core framework
npm install next@latest react@latest react-dom@latest typescript@latest

# AI
npm install ai @ai-sdk/anthropic zod

# Database
npm install drizzle-orm @neondatabase/serverless
npm install -D drizzle-kit

# Auth
npm install next-auth@5 @auth/drizzle-adapter

# Plaid
npm install plaid react-plaid-link

# UI
npm install tailwindcss @tailwindcss/postcss
npx shadcn@latest init
# Then add components as needed: npx shadcn@latest add button card dialog table chart ...

# URL state
npm install nuqs

# Notifications
npm install sonner

# Dev
npm install -D vitest @vitejs/plugin-react playwright eslint prettier
```

## Environment Variables Required

```env
# Database
DATABASE_URL=postgresql://...@neon.tech/finally

# Auth
AUTH_SECRET=<generated-secret>
AUTH_URL=http://localhost:3000

# Anthropic
ANTHROPIC_API_KEY=sk-ant-...

# Plaid
PLAID_CLIENT_ID=...
PLAID_SECRET=...
PLAID_ENV=sandbox  # sandbox | development | production

# Encryption
ENCRYPTION_KEY=<32-byte-hex-key-for-aes-256>
```

## Version Verification Note

**IMPORTANT:** Versions listed are based on training data through May 2025 and project memory. Before running `npm install`, verify latest stable versions:
- `npm view next version`
- `npm view ai version`
- `npm view drizzle-orm version`
- `npm view plaid version`
- `npm view next-auth version`

The AI SDK v6 breaking changes documented in project memory are confirmed and critical -- do not use v4/v3 patterns.

## Sources

- Project MEMORY.md (primary -- contains verified AI SDK v6 API changes)
- Project PROJECT.md (requirements and constraints)
- Training data through May 2025 (MEDIUM confidence on specific version numbers)
- CFPB API endpoints verified in project memory
