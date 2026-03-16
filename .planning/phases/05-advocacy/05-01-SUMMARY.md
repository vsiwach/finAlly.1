---
phase: 05-advocacy
plan: 01
subsystem: complaints
tags: [ai-sdk, streaming, drizzle, cfpb, complaint-drafting, advocacy]

requires:
  - phase: 04-intelligence
    provides: detected issues schema and IssueCard component
  - phase: 01-foundation
    provides: auth, db, AI SDK patterns
provides:
  - complaints table schema with status tracking
  - complaint CRUD queries with auth checks
  - AI narrative drafting with advocacy framing
  - 5-step CFPB portal submission guide
  - side-by-side complaint editor with streaming
  - IssueCard draft complaint wiring
affects: [05-02, 05-03, recommendations]

tech-stack:
  added: []
  patterns: [streaming-to-textarea, debounced-auto-save, portal-guide-steps]

key-files:
  created:
    - finally/src/shared/db/schema/complaints.ts
    - finally/src/features/complaints/lib/types.ts
    - finally/src/features/complaints/lib/complaint-queries.ts
    - finally/src/features/complaints/lib/complaint-drafter.ts
    - finally/src/features/complaints/lib/portal-steps.ts
    - finally/src/app/api/complaints/route.ts
    - finally/src/app/api/complaints/[id]/route.ts
    - finally/src/app/api/complaints/draft/route.ts
    - finally/src/features/complaints/components/ComplaintEditor.tsx
    - finally/src/features/complaints/components/ComplaintsList.tsx
    - finally/src/features/complaints/components/PortalGuide.tsx
    - finally/src/app/(auth)/dashboard/complaints/page.tsx
    - finally/src/app/(auth)/dashboard/complaints/[id]/page.tsx
    - finally/tests/complaints/complaint-queries.test.ts
    - finally/tests/complaints/complaint-drafter.test.ts
    - finally/tests/complaints/portal-steps.test.ts
  modified:
    - finally/src/shared/db/index.ts
    - finally/src/features/detection/components/IssueCard.tsx
    - finally/src/features/design-system/components/app-shell.tsx

key-decisions:
  - "Advocacy framing throughout: potential concern never violation, banned accusatory phrases"
  - "Streaming AI narrative into textarea on mount with debounced 1s auto-save via PATCH"
  - "StatusHistory as jsonb array with append-on-change for audit trail"
  - "Base-UI Select component for status dropdown (matches existing shadcn/base-ui pattern)"

patterns-established:
  - "Streaming-to-textarea: POST /api/complaints/draft streams AI response, client reads SSE and appends to textarea state"
  - "Portal guide pattern: PORTAL_STEPS constant with buildPortalStepData for pre-filling from complaint record"
  - "Complaint status lifecycle: drafting -> ready -> submitted -> company_responded -> escalated -> resolved"

requirements-completed: [COMPLAINT-01, COMPLAINT-02, COMPLAINT-03, COMPLAINT-04]

duration: 8min
completed: 2026-03-16
---

# Phase 5 Plan 1: Complaint System Summary

**One-click complaint creation from detected issues with AI-drafted narratives using advocacy framing, side-by-side editor, and 5-step CFPB portal submission guide**

## Performance

- **Duration:** 8 min
- **Started:** 2026-03-16T21:52:39Z
- **Completed:** 2026-03-16T22:01:00Z
- **Tasks:** 2
- **Files modified:** 19

## Accomplishments
- Complete complaint pipeline from issue detection to CFPB portal preparation
- AI narrative drafting with streamText, reusing chat tools (searchCfpbKnowledge, lookupComplaints)
- Side-by-side editor with evidence panel, character count, and debounced auto-save
- 5-step CFPB portal guide with pre-filled values and clipboard copy
- IssueCard wired with Draft Complaint button that creates complaint and navigates to editor
- 18 tests passing across queries, drafter, and portal steps

## Task Commits

Each task was committed atomically:

1. **Task 1: Complaint schema, types, queries, AI drafter, portal steps, and API routes** - `9419087` (test: RED), `02b707f` (feat: GREEN)
2. **Task 2: Complaint editor UI, complaints list, IssueCard wiring, and nav** - `b89044d` (feat)

## Files Created/Modified
- `finally/src/shared/db/schema/complaints.ts` - Complaints table with status, evidence, CFPB product mapping
- `finally/src/features/complaints/lib/types.ts` - ComplaintStatus, ISSUE_TO_CFPB_PRODUCT, CFPB_PRODUCTS
- `finally/src/features/complaints/lib/complaint-queries.ts` - createComplaintFromIssue, getComplaintsForUser, getComplaint, updateComplaint
- `finally/src/features/complaints/lib/complaint-drafter.ts` - AI system prompt with advocacy rules, buildDraftRequest
- `finally/src/features/complaints/lib/portal-steps.ts` - PORTAL_STEPS (5 steps), buildPortalStepData
- `finally/src/app/api/complaints/route.ts` - POST (create from issue), GET (list)
- `finally/src/app/api/complaints/[id]/route.ts` - GET (single), PATCH (update)
- `finally/src/app/api/complaints/draft/route.ts` - POST streaming AI narrative
- `finally/src/features/complaints/components/ComplaintEditor.tsx` - Side-by-side editor with streaming
- `finally/src/features/complaints/components/ComplaintsList.tsx` - Complaints list with status badges
- `finally/src/features/complaints/components/PortalGuide.tsx` - 5-step CFPB guide with copy buttons
- `finally/src/app/(auth)/dashboard/complaints/page.tsx` - Complaints list page
- `finally/src/app/(auth)/dashboard/complaints/[id]/page.tsx` - Complaint detail/editor page
- `finally/src/shared/db/index.ts` - Added complaintsSchema to drizzle config
- `finally/src/features/detection/components/IssueCard.tsx` - Added Draft Complaint button
- `finally/src/features/design-system/components/app-shell.tsx` - Added Complaints and Recommendations nav links

## Decisions Made
- Advocacy framing throughout: "potential concern" never "violation", banned accusatory phrases list
- Streaming AI narrative into textarea on mount with debounced 1s auto-save via PATCH
- StatusHistory as jsonb array with append-on-change for audit trail
- Base-UI Select component for status dropdown (matches existing shadcn/base-ui pattern)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
- Select component onValueChange type requires `string | null` parameter (base-ui pattern), fixed with null guard
- Git repo structure: `finally/` is a separate git repo from the project root, requiring commits from root directory

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Complaint system fully operational, ready for recommendations (05-02) and action center (05-03)
- Complaints API can be extended with webhook status updates
- Portal guide pattern reusable for other multi-step user workflows

---
*Phase: 05-advocacy*
*Completed: 2026-03-16*
