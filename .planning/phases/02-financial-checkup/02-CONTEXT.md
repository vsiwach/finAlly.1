# Phase 2: Financial Checkup - Context

**Gathered:** 2026-03-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Users complete CFPB's 10-question financial well-being assessment and receive an IRT-scored 0-100 result with national benchmarks, see personalized issue surfacing based on results, and can ask financial questions via an AI agent grounded in CFPB data with citations. All of this works before connecting a bank account. Plaid integration, misbehavior detection, and complaint filing are later phases.

</domain>

<decisions>
## Implementation Decisions

### Assessment Experience
- One question at a time — Typeform-style focused flow with progress bar at top
- Centered card layout with large text — question dominates the screen, answer options as full-width vertical stacked buttons below
- CFPB's 5-point Likert scales rendered as vertical stacked buttons (not slider, not horizontal row)
- Assessment works without signup — "try before signup" per Phase 1 decision
- Signup prompted after showing score, to save results and get personalized recommendations (score shown freely)

### Score & Results Display
- Large bold 0-100 number inside a colored circular gauge/ring — color shifts red→yellow→green based on score
- Benchmark comparison: simple peer average format — "You scored 67. People your age average 58." User picks which demographic to compare (age, income, education)
- Personalized issue surfacing via 2-3 insight cards below the score — actionable, not preachy. Each links to relevant CFPB article. Example: "Your responses suggest you may struggle with unexpected expenses"
- Integrated chat prompt at bottom of results based on user's weakest area — pre-populated suggested question like "Ask: How can I build an emergency fund?"

### AI Chat Interface
- Dedicated full page at its own route (/chat) — first-class feature, not a widget or panel
- Knowledgeable advocate tone — direct, factual, on the user's side. Think consumer reporter, not chatbot. "I found that your bank charges above-average fees. Here's what CFPB says..."
- CFPB citations displayed as source cards after each response — Perplexity AI style. Cards show title, snippet, and link to CFPB source
- AI agent NEVER provides directive financial advice ("you should") — frames all output as advocacy and information (AGENT-04)
- Personalized suggested questions based on checkup results, not static categories
- Agent uses tool calling to access CFPB knowledge base (Ask CFPB RAG, complaint data) and personalizes when financial data available (AGENT-03, AGENT-05)

### Checkup-to-Agent Flow
- Results page is a scroll-down progression: score → insight cards → chat prompt. Natural "what" to "what now" flow
- Clicking the chat prompt opens the full /chat page with the suggested question pre-filled. Agent starts responding immediately
- Agent always has access to user's checkup results during conversation — personalizes responses based on score and weak areas
- Non-signed-up visitors get 3-5 free agent messages after taking the quiz, then signup prompt. "Sign up to continue the conversation and save your results"

### Claude's Discretion
- Exact animation/transition for question cards
- Progress bar design details
- Specific color values for the score gauge gradient
- Loading states and error handling for AI responses
- Exact number of free messages before signup gate (3-5 range)
- How chat history is stored/retrieved for signed-in users
- Mobile responsive layout adjustments

</decisions>

<specifics>
## Specific Ideas

- Results page mirrors the "try before signup" philosophy — score and insights shown freely, signup only to save
- Chat prompt on results page creates a seamless bridge to the AI agent — not a separate discovery
- Perplexity AI as reference for how source cards should look after agent responses
- Typeform as reference for the one-at-a-time assessment flow
- Agent should feel like a "knowledgeable consumer reporter on your side" — not a generic chatbot

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- Auth feature module exists at `src/features/auth/` — Google/Apple OAuth already set up
- Database schema at `src/shared/db/schema/auth.ts` — will need new tables for checkup results and chat history
- Modular architecture established: `src/features/`, `src/shared/`, `src/app/`

### Established Patterns
- Features never import from other features, only from shared (modular architecture rule)
- AI SDK v6 breaking changes: `sendMessage` (not `handleSubmit`), `status` (not `isLoading`), `inputSchema` (not `parameters`), `stopWhen: stepCountIs(3)` (not `maxSteps`)
- Next.js 14+ App Router with Tailwind + shadcn/ui
- Drizzle ORM with Neon Postgres

### Integration Points
- New feature modules needed: `src/features/checkup/` (assessment + scoring) and `src/features/chat/` (AI agent)
- CFPB data pipeline from Phase 1 provides: Ask CFPB RAG, complaint database access, well-being survey benchmarks
- Auth session from Phase 1 for gating saved results and chat history
- API routes: `/api/chat` (AI SDK default), assessment submission endpoint, score retrieval

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 02-financial-checkup*
*Context gathered: 2026-03-15*
