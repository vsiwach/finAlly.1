---
phase: 04-intelligence
plan: 03
subsystem: ui
tags: [react, tailwind, shadcn, dashboard, detection, cfpb, webhooks]

# Dependency graph
requires:
  - phase: 04-01
    provides: Detection engine, detected issues DB, queries
  - phase: 04-02
    provides: Company report card API, institution scorer, CFPB client
provides:
  - Issues dashboard page at /dashboard/issues with prioritized list and filters
  - Company report card page at /dashboard/company with search and institution scores
  - Alert banner component for dashboard home
  - Webhook-triggered automatic detection after transaction sync
affects: [05-advocacy, 06-polish]

# Tech tracking
tech-stack:
  added: []
  patterns: [fire-and-forget async webhook side-effects, debounced autocomplete search, severity-sorted issue display]

key-files:
  created:
    - finally/src/features/detection/components/IssuesDashboard.tsx
    - finally/src/features/detection/components/IssueCard.tsx
    - finally/src/features/detection/components/IssueBanner.tsx
    - finally/src/features/company-intel/components/CompanySearch.tsx
    - finally/src/features/company-intel/components/ReportCard.tsx
    - finally/src/features/company-intel/components/InstitutionScores.tsx
    - finally/src/app/(auth)/dashboard/issues/page.tsx
    - finally/src/app/(auth)/dashboard/company/page.tsx
    - finally/tests/detection/issues-dashboard.test.tsx
  modified:
    - finally/src/app/api/detection/route.ts
    - finally/src/features/accounts/lib/plaid-webhooks.ts

key-decisions:
  - "PATCH handler added to /api/detection for issue dismiss action (Rule 2 auto-fix)"
  - "Company page is client component (not server) for interactive search + report card state"
  - "Fire-and-forget runDetection after both SYNC_UPDATES_AVAILABLE and INITIAL_UPDATE webhooks"

patterns-established:
  - "Severity-sorted display: high > medium > low with color-coded badges"
  - "Debounced autocomplete: 300ms delay with cancellation on unmount"
  - "Async side-effect pattern: non-blocking .catch() after webhook sync"

requirements-completed: [DETECT-06, COMPANY-01, COMPANY-02, COMPANY-03, COMPANY-04]

# Metrics
duration: 5min
completed: 2026-03-16
---

# Phase 4 Plan 3: Intelligence UI Summary

**Issues dashboard with severity-prioritized detection results, company CFPB report cards with industry comparison, institution scoring, and webhook-triggered auto-detection**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-16T02:00:00Z
- **Completed:** 2026-03-16T02:05:00Z
- **Tasks:** 3 (2 auto + 1 auto-approved checkpoint)
- **Files modified:** 11

## Accomplishments
- Issues dashboard at /dashboard/issues with severity-sorted list, filter controls, stats bar, run detection button, and dismissible issue cards with evidence expansion
- Company report cards at /dashboard/company with debounced autocomplete search, response breakdown bars, industry comparison metrics, and connected institution auto-scoring
- Alert banner component showing new issue count with severity breakdown for dashboard home integration
- Webhook pipeline wired to trigger detection after every transaction sync (fire-and-forget pattern)

## Task Commits

Each task was committed atomically:

1. **Task 1: Issues dashboard UI and company report card UI** - `642e929` (feat)
2. **Task 2: Wire detection into webhook pipeline** - `dfc176e` (feat)
3. **Task 3: Visual verification** - Auto-approved (checkpoint)

## Files Created/Modified
- `finally/src/features/detection/components/IssueCard.tsx` - Individual issue card with severity badge, evidence expansion, dismiss action
- `finally/src/features/detection/components/IssueBanner.tsx` - Alert banner for dashboard with severity-colored background
- `finally/src/features/detection/components/IssuesDashboard.tsx` - Full issues page with stats, filters, sorted list, run detection
- `finally/src/features/company-intel/components/CompanySearch.tsx` - Debounced autocomplete company search
- `finally/src/features/company-intel/components/ReportCard.tsx` - Company report card with metrics, breakdown bars, industry comparison
- `finally/src/features/company-intel/components/InstitutionScores.tsx` - Connected institution CFPB scores with view-full-report links
- `finally/src/app/(auth)/dashboard/issues/page.tsx` - Issues page route (server component wrapper)
- `finally/src/app/(auth)/dashboard/company/page.tsx` - Company page route (client component for interactive state)
- `finally/src/app/api/detection/route.ts` - Added PATCH handler for issue status updates
- `finally/src/features/accounts/lib/plaid-webhooks.ts` - Added fire-and-forget runDetection after sync
- `finally/tests/detection/issues-dashboard.test.tsx` - 5 tests for dashboard rendering, sorting, empty state, filters

## Decisions Made
- Added PATCH handler to /api/detection route for issue dismiss action (Rule 2: missing critical functionality needed by IssueCard dismiss button)
- Company page implemented as client component rather than server component to manage interactive search and selected-company state
- Detection triggers on both SYNC_UPDATES_AVAILABLE and INITIAL_UPDATE webhook codes (covers ongoing syncs and first-connection syncs)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Added PATCH handler to detection API route**
- **Found during:** Task 1 (IssueCard dismiss button needs API endpoint)
- **Issue:** IssueCard's dismiss button calls PATCH /api/detection but no PATCH handler existed
- **Fix:** Added PATCH handler with input validation and auth check
- **Files modified:** finally/src/app/api/detection/route.ts
- **Verification:** TypeScript compiles, handler follows existing route patterns
- **Committed in:** 642e929 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 missing critical)
**Impact on plan:** Essential for issue dismiss functionality. No scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Intelligence layer complete: detection engine, company intel, and UI all wired together
- Ready for Phase 5 (Advocacy) which builds on detected issues to help users take action
- Pre-existing test failure in data-pipeline/sources.test.ts is unrelated to this plan

## Self-Check: PASSED

All 9 created files verified on disk. Both task commits (642e929, dfc176e) confirmed in git log.

---
*Phase: 04-intelligence*
*Completed: 2026-03-16*
