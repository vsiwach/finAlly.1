# Phase 5: Advocacy - Context

**Gathered:** 2026-03-16
**Status:** Ready for planning

<domain>
## Phase Boundary

Users can fight back against financial misbehavior through AI-drafted complaints and find better products ranked by consumer outcomes. This phase covers: one-click complaint drafting from detected issues, complaint review/editing, CFPB portal submission guidance, complaint status tracking with escalation suggestions, and advocacy-ranked product recommendations across all consumer finance categories. Guided financial decision workflows are Phase 6.

</domain>

<decisions>
## Implementation Decisions

### Complaint Drafting
- One-click "Draft Complaint" button on each detected issue card — immediately generates AI narrative and opens editor
- Complaints only from detected issues (no manual filing) — keeps flow evidence-backed
- Side-by-side editor layout: evidence panel on left (transactions, dates, amounts), editable narrative on right
- AI draft includes: issue details + relevant regulations (TILA, FCRA, etc.) + CFPB complaint stats for the company ("X has N complaints for this issue type") + suggested resolution (refund amount, fee reversal, rate adjustment)
- Educational/advocacy framing maintained — "potential concern" not "violation" (carrying forward from Phase 4)

### Portal Submission Guidance
- Claude's Discretion — step-by-step guidance through CFPB's complaint portal submission process
- No automated submission (no public API exists) — guided portal preparation only (established project decision)

### Complaint Tracking
- Manual status updates via simple dropdown (submitted, company responded, resolved, etc.)
- Complaints tab in the main dashboard — alongside issues and accounts
- Simple status list: status badge + date for each update. Clean and minimal, matching existing issue card patterns

### Escalation
- AI-recommended escalation paths — agent analyzes specific situation (company, issue type, complaint history) and recommends best escalation path
- Can include CFPB escalation options, state AG, BBB, social media, small claims — AI picks based on context

### Product Recommendations
- All consumer finance categories: credit cards, banking, loans, mortgages
- Comparison table layout — side-by-side (2-3 products) with rows for fees, rates, complaint score, features
- Dedicated /recommendations page in main nav
- Category-specific ranking formulas: credit cards weighted by fees + complaint score, mortgages by rates + complaint score, etc.
- Each recommendation shows embedded company CFPB complaint report card (report card component already exists)
- Explicit disclosure that recommendations are advocacy-based, not commission-based (RECS-04)

### Claude's Discretion
- Portal submission guidance UX (wizard, checklist, or inline instructions)
- Exact complaint narrative structure and sections
- Recommendation data sourcing strategy per category (credit card agreements data exists; other categories use complaint data + publicly available terms)
- Specific ranking formula weights per product category
- Personalization logic for recommendations based on user's financial profile
- How escalation suggestions are surfaced (inline on complaint detail, via chat agent, or both)

</decisions>

<specifics>
## Specific Ideas

- Side-by-side complaint editor mirrors the "evidence + narrative" duality — user sees proof while writing the story
- One-click draft from issue card continues the "immediate value" pattern — no friction between detecting a problem and acting on it
- Comparison table for recommendations gives an analytical, trust-building feel — not a "sponsored picks" vibe
- AI-recommended escalation is the most personalized approach — leverages the existing AI agent and CFPB data
- Manual status tracking is pragmatic given no CFPB status API — keeps it simple and reliable

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `detectedIssues` table with type, severity, evidence (JSONB), regulation, institutionName — complaint drafting reads directly from this
- `getCompanyReportCard()` in company-intel — embed mini report cards in recommendations
- `scoreConnectedInstitutions()` — personalize recommendations based on user's current institutions
- Chat AI with `streamText()` + tool calling — extend for complaint narrative generation and escalation analysis
- `searchCfpbKnowledge` and `lookupComplaints` tools — reuse for complaint context and escalation data
- IssueCard component — add "Draft Complaint" action button
- ReportCard component — embed in recommendation comparison table
- shadcn/ui: card, badge, button, select, sheet, dropdown-menu, input, table components available
- `formatCurrency()`, `formatDate()` formatters in design-system

### Established Patterns
- Feature modules in `src/features/` — new modules: `src/features/complaints/`, `src/features/recommendations/`
- Features never import from other features, only from shared
- API routes in `src/app/api/` with auth session validation
- Drizzle ORM with Neon Postgres for DB operations
- AI SDK v6: `streamText()`, `tool()` with `inputSchema`, `stopWhen: stepCountIs()`, `toUIMessageStreamResponse()`
- Detection API pattern: GET (fetch), PATCH (update status) — reuse for complaints

### Integration Points
- Detection feature → Complaints: "Draft Complaint" button on issue cards triggers complaint creation
- Company-intel feature → Recommendations: report card data feeds into recommendation rankings
- Chat feature → Escalation: AI agent analyzes situation and recommends escalation paths
- Dashboard layout → New tabs: Complaints tab, Recommendations page in nav
- CFPB client → Recommendations: complaint data for ranking, agreement data for credit card terms

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 05-advocacy*
*Context gathered: 2026-03-16*
