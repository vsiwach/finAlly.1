# Phase 1: Foundation - Context

**Gathered:** 2026-03-15
**Status:** Ready for planning

<domain>
## Phase Boundary

Secure authentication system, encrypted data layer, CFPB data pipeline (6 data sources), and design system/component library. This is the infrastructure everything else builds on. No Plaid integration, no AI agent, no detection — those are later phases.

</domain>

<decisions>
## Implementation Decisions

### Auth & Trust Signals
- Google/Apple OAuth buttons only — no email/password forms. Cleanest path to account creation
- MFA: Required when user connects Plaid (Phase 3) — not forced on initial signup. Use authenticator app (TOTP), not SMS
- Sessions: 30-day persistence. Re-authenticate for sensitive actions (connecting bank, deleting data)
- Trust signals: All four approaches — CFPB data sourcing prominently shown, security badges, transparent data access panel before bank connection, and Plaid Link's built-in trust messaging
- Show "Powered by CFPB public data" prominently throughout the app

### CFPB Data Pipeline Strategy
- Complaint database (14M+): Hybrid approach — live API for searches, batch ingest aggregate stats for company scores and trend dashboards
- Ask CFPB articles: RAG with embeddings (pgvector) + always include source links so users can verify on CFPB.gov. Indexed and cited.
- Credit card agreements + well-being survey data: Batch ingest now (Phase 2 needs them soon)
- HMDA mortgage data + nonbank registry: Batch ingest (all datasets ingested in Phase 1 for completeness)
- Refresh frequency: Weekly automated cron job for batch-ingested data

### Design Language
- Visual vibe: Mercury/Brex fintech-polished — clean whites, subtle gradients, professional but warm. Trust through simplicity
- Color palette: Own brand palette — deep blue/teal that says "advocacy" without copying CFPB. Independent identity
- Typography: System fonts (Inter/SF Pro), generous whitespace. Fast loading, clean reading. Like Linear
- Dark mode: Support from day one — system preference detection + toggle. Modern expectation for a serious app
- Layout: Uncluttered dashboards, clear visual hierarchy, trust signals woven into every screen
- Financial data formatting: Currency with proper symbols, percentages with decimals, dates unambiguous

### Landing & Onboarding Experience
- Landing page: "Try before signup" — let visitors look up a company's complaint report card or try the well-being quiz WITHOUT signing up. Hook them with value first
- Primary CTA: "Check your financial well-being" — leads to the 10-question assessment. Value-first, signup prompted to save results
- After signup: Straight into the financial checkup (10-question well-being assessment). Score is the first "aha" moment
- Features available without account: Company report cards, well-being quiz, Ask CFPB search — all free without signup. Personalization and saving require account

### Claude's Discretion
- Exact component library structure (shadcn/ui customization)
- Database schema details for CFPB data storage
- Cron job implementation details (Vercel cron vs. external)
- Exact embedding model and chunking strategy for Ask CFPB RAG
- Loading states, error boundaries, empty state designs

</decisions>

<specifics>
## Specific Ideas

- "Clean designed dashboards built for trust" — user emphasized trust-first, professional design as a core requirement
- Mercury/Brex as visual reference — polished fintech, not government website
- Linear as typography/spacing reference — generous whitespace, system fonts
- Company report cards as a free hook — viral potential when people look up their bank
- Well-being quiz as the conversion funnel — take quiz free, save score requires signup
- CFPB sourcing should be visible but FinAlly should have its own brand identity (not look like a government site)

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- None — greenfield project, Phase 1 creates the foundation

### Established Patterns
- None yet — this phase establishes patterns for all subsequent phases
- Memory note: AI SDK v6 has breaking changes (sendMessage not handleSubmit, inputSchema not parameters, etc.)
- Modular architecture: src/features/, src/shared/, src/app/ (features never import from other features)

### Integration Points
- This phase creates integration points for all subsequent phases:
  - Auth session → consumed by Plaid (Phase 3), AI agent (Phase 2)
  - CFPB data services → consumed by AI agent (Phase 2), company intelligence (Phase 4), recommendations (Phase 5)
  - Design system → consumed by all phases
  - Database schema → extended by all phases

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 01-foundation*
*Context gathered: 2026-03-15*
