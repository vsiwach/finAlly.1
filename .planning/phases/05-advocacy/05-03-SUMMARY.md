---
phase: 05-advocacy
plan: 03
subsystem: recommendations
tags: [ranking-engine, personalization, plaid, cfpb-complaints, comparison-table, advocacy]

requires:
  - phase: 04-intelligence
    provides: "Company report cards and complaint scoring"
  - phase: 03-connected-accounts
    provides: "Plaid account data for user profiling"
provides:
  - "Category-specific ranking engine (credit cards, banking, loans, mortgages)"
  - "User financial profile builder from Plaid data"
  - "Comparison table with mini report cards"
  - "Advocacy disclosure banner"
  - "GET /api/recommendations endpoint"
affects: [06-polish, future-phases]

tech-stack:
  added: []
  patterns: ["advocacy-ranked scoring", "complaint score from report card metrics", "relevance filtering with institution deprioritization"]

key-files:
  created:
    - finally/src/features/recommendations/lib/types.ts
    - finally/src/features/recommendations/lib/ranking-engine.ts
    - finally/src/features/recommendations/lib/personalization.ts
    - finally/src/features/recommendations/lib/recommendation-queries.ts
    - finally/src/features/recommendations/components/RecommendationsPage.tsx
    - finally/src/features/recommendations/components/ComparisonTable.tsx
    - finally/src/features/recommendations/components/MiniReportCard.tsx
    - finally/src/features/recommendations/components/AdvocacyDisclosure.tsx
    - finally/src/app/api/recommendations/route.ts
    - finally/src/app/(auth)/dashboard/recommendations/page.tsx
    - finally/tests/recommendations/ranking-engine.test.ts
    - finally/tests/recommendations/personalization.test.ts
  modified: []

key-decisions:
  - "Complaint score uses rates (timely 40%, inverse dispute 30%, log volume 30%) not raw counts to avoid penalizing large banks"
  - "Credit card feature score: APR 50%, annual fee 30%, late fee 20% normalized to 0-100"
  - "filterByRelevance deprioritizes current institutions by -15 points, boosts alternatives by +5 when issues detected"
  - "HMDA mortgage integration deferred -- complaint-only ranking with disclosure for now"

patterns-established:
  - "Advocacy scoring: weighted composite of complaint metrics + product features where available"
  - "Relevance filtering: deprioritize current institutions, boost alternatives when user has detected issues"

requirements-completed: [RECS-01, RECS-02, RECS-03, RECS-04]

duration: 5min
completed: 2026-03-16
---

# Phase 05 Plan 03: Recommendations Summary

**Advocacy-ranked product recommendations with category-specific scoring, Plaid-based personalization, comparison tables with embedded CFPB report cards**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-16T21:51:56Z
- **Completed:** 2026-03-16T21:57:00Z
- **Tasks:** 2
- **Files modified:** 12

## Accomplishments
- Ranking engine with category-specific formulas: credit cards use 40% complaint + 60% feature score; banking/loans/mortgages use complaint-only with disclosure
- Personalization from Plaid account data: detects account types, balances, connected institutions, and detected issues for relevance filtering
- Comparison table showing 3 products side-by-side with APR, fees, complaint scores, and mini CFPB report cards
- Advocacy disclosure banner prominently explains ranking methodology

## Task Commits

Each task was committed atomically:

1. **Task 1: Ranking engine, personalization, queries, and API (TDD)** - `120ab3a` (test: RED), `942ca7e` (feat: GREEN)
2. **Task 2: Recommendations page with comparison table, mini report cards, and disclosure** - `5fb8785` (feat)

## Files Created/Modified
- `finally/src/features/recommendations/lib/types.ts` - ProductCategory, ProductScore, UserFinancialProfile, CreditCardProduct types
- `finally/src/features/recommendations/lib/ranking-engine.ts` - computeComplaintScore, rankCreditCards, rankBanking, rankLoans, rankMortgages
- `finally/src/features/recommendations/lib/personalization.ts` - buildUserProfile from Plaid data, filterByRelevance
- `finally/src/features/recommendations/lib/recommendation-queries.ts` - getCreditCardProducts, getTopCompanies
- `finally/src/features/recommendations/components/AdvocacyDisclosure.tsx` - Prominent banner with expandable methodology, AdvocacyBadge
- `finally/src/features/recommendations/components/MiniReportCard.tsx` - Compact complaint score, timely rate, dispute rate
- `finally/src/features/recommendations/components/ComparisonTable.tsx` - 3-column table with pagination, credit card APR/fee rows
- `finally/src/features/recommendations/components/RecommendationsPage.tsx` - Category tabs, API integration, loading skeleton
- `finally/src/app/api/recommendations/route.ts` - GET endpoint with auth, category param, ranked results
- `finally/src/app/(auth)/dashboard/recommendations/page.tsx` - Dashboard route
- `finally/tests/recommendations/ranking-engine.test.ts` - 8 tests for scoring and ranking
- `finally/tests/recommendations/personalization.test.ts` - 4 tests for profile building and relevance filtering

## Decisions Made
- Complaint score uses rates (timely 40%, inverse dispute 30%, log-scaled volume 30%) not raw counts to avoid penalizing large banks
- Credit card feature score weighted: APR 50%, annual fee 30%, late fee 20%, normalized to 0-100
- filterByRelevance applies -15 point penalty to current institutions, +5 boost to alternatives when user has detected issues
- HMDA mortgage integration deferred (complaint-only ranking with disclosure for now)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed formatCurrency type error in ComparisonTable**
- **Found during:** Task 2
- **Issue:** `ProductScore.features` values are `string | number | null`, but `formatCurrency` expects `number`
- **Fix:** Wrapped with `Number()` cast for fee display
- **Files modified:** ComparisonTable.tsx
- **Verification:** `npx tsc --noEmit` passes
- **Committed in:** `5fb8785`

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Minor type fix, no scope creep.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Recommendations system fully functional with /dashboard/recommendations page
- All 12 tests pass
- Ready for Phase 6 polish or additional advocacy features

---
*Phase: 05-advocacy*
*Completed: 2026-03-16*
