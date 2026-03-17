# Phase 6: Guided Workflows - Context

**Gathered:** 2026-03-17
**Status:** Ready for planning

<domain>
## Phase Boundary

Structured, data-driven financial decision workflows — Disputing Charges, Choosing a Credit Card, and Buying a House — personalized with Plaid data and CFPB datasets. Each workflow shows progress and supports save/resume. Adding new workflow types beyond these three is out of scope.

</domain>

<decisions>
## Implementation Decisions

### Workflow Structure
- Multi-step wizard with one focused step per screen, numbered stepper bar at top (e.g., "Select charge → Gather evidence → Review → Submit")
- Completed steps get a checkmark, current step highlighted — standard wizard pattern
- All three workflows share the same wizard component framework — only content and steps differ per workflow
- Linear step progression with ability to skip optional steps (required steps must be completed)
- Back/Next navigation between steps

### Save & Resume
- Auto-save per step — each completed step is automatically saved to the database
- When user returns, they land on the last incomplete step
- No manual save button needed

### Data Personalization
- Auto-populated fields from Plaid data — workflow steps pre-fill with user's actual data (flagged transactions, current APR/fees, account balances)
- User confirms or edits auto-populated data before proceeding
- Manual entry fallback for users without Plaid — fields are empty, user fills manually. Subtle prompt suggests connecting accounts but it's not required
- HMDA mortgage data shown as local market context — "In your area, median mortgage rate is X%, lenders approved Y% of applicants with your profile." Benchmarks, not specific lender recommendations
- Dispute workflow's final step seamlessly hands off to Phase 5 complaint system — pre-fills complaint draft with evidence gathered during workflow
- Credit card workflow's final step reuses Phase 5 ComparisonTable component filtered to credit cards and personalized by workflow answers

### Content Depth & AI Role
- Contextual tips per step: 1-2 sentence explanation of why this step matters + expandable "Learn more" linking to relevant CFPB Ask CFPB article
- Embedded "Ask about this" help button per step — opens contextual chat panel (slide-over). Agent knows which workflow step user is on and their data. Closes to return to step
- Pre-defined step templates with AI-filled slots — structure is fixed, content personalized based on user data (e.g., "Your estimated monthly payment" calculated from profile)

### Entry Points & Discovery
- Dedicated /workflows page in main nav — shows available workflows as cards with descriptions and status (not started / in progress / completed)
- Contextual deep links from other features: detected fee issue → "Dispute this charge" starts dispute workflow pre-filled; recommendations page → "Find the right card" starts credit card workflow
- AI chat agent gets a new tool to suggest relevant workflows during conversations — e.g., user asks about disputing → agent responds with info AND a "Start Dispute Workflow" action card
- Workflows require login — non-logged-in users see workflow descriptions but must sign in to start

### Progress & Completion
- Numbered stepper bar at top of each workflow showing step names with checkmarks for completed steps
- Summary + next actions screen on completion — shows what was accomplished with clear next action buttons (e.g., dispute → "File CFPB Complaint" or "Dispute with Bank")
- Completed workflows accessible on /workflows page with "Completed" badge — user can re-open to see summary/results (read-only)
- Multiple instances of same workflow allowed (e.g., two dispute workflows for different charges)

### Claude's Discretion
- Exact step definitions for each workflow (number of steps, step names, step content)
- Wizard component implementation details (animation, transitions)
- Contextual chat panel implementation (sheet, modal, or slide-over)
- Database schema for workflow state persistence
- How deep links pass context to pre-fill workflow fields
- Mobile responsive layout adjustments for stepper and wizard

</decisions>

<specifics>
## Specific Ideas

- Shared wizard framework across all three workflows keeps UX consistent and reduces code — content is what varies, not structure
- Auto-populated fields continue the "immediate value from your data" pattern established across Phases 3-5
- Seamless dispute-to-complaint handoff creates a single continuous flow from detection → workflow → complaint filing
- Reusing ComparisonTable from Phase 5 in the credit card workflow avoids duplicate ranking logic
- AI agent's new suggest-workflow tool makes workflows discoverable through natural conversation
- HMDA data as market context (not lender recommendations) stays within advocacy framing — "here's what the market looks like" vs "use this lender"

</specifics>

<code_context>
## Existing Code Insights

### Reusable Assets
- `ComparisonTable` component (Phase 5 recommendations) — embed in credit card workflow final step
- `ReportCard` component — show company report cards within workflow steps
- `detectedIssues` table + detection engine — feed flagged transactions into dispute workflow
- `complaints` table + complaint drafting — handoff target for dispute workflow completion
- `ranking-engine.ts` + `personalization.ts` — reuse for credit card workflow recommendations
- Chat AI with `streamText()` + tool calling — extend for embedded workflow help and suggest-workflow tool
- `searchCfpbKnowledge` tool — link CFPB articles in contextual tips
- `plaidAccounts` / `plaidTransactions` / `plaidItems` tables — auto-populate workflow fields
- `getCompanyReportCard()` — market context within mortgage workflow
- shadcn/ui: card, badge, button, stepper patterns available
- `formatCurrency()`, `formatDate()` formatters

### Established Patterns
- Feature modules in `src/features/` — new module: `src/features/workflows/`
- Features never import from other features, only from shared
- API routes in `src/app/api/` with auth session validation
- Drizzle ORM with Neon Postgres for DB operations
- AI SDK v6: `streamText()`, `tool()` with `inputSchema`, `stopWhen: stepCountIs()`, `toUIMessageStreamResponse()`
- Auto-save pattern similar to complaint status history (jsonb state tracking)

### Integration Points
- Detection feature → Workflows: "Dispute this charge" deep link from issue cards
- Recommendations feature → Workflows: "Find the right card" deep link from recommendations page
- Complaints feature → Workflows: Dispute workflow hands off to complaint drafting
- Chat feature → Workflows: New suggest-workflow tool + embedded contextual help panel
- CFPB data pipeline → Workflows: Ask CFPB articles for contextual tips, HMDA data for mortgage context
- Dashboard nav → New "Workflows" nav item at `/workflows`

</code_context>

<deferred>
## Deferred Ideas

None — discussion stayed within phase scope

</deferred>

---

*Phase: 06-guided-workflows*
*Context gathered: 2026-03-17*
