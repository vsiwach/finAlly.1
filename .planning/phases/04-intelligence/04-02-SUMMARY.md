---
phase: 04-intelligence
plan: 02
subsystem: api
tags: [cfpb, report-card, company-intel, plaid, drizzle, cache]

requires:
  - phase: 01-foundation
    provides: "CFPB client (cfpb-client.ts), companyStats schema, DB connection"
  - phase: 03-connected-accounts
    provides: "plaidItems table with institution names"
provides:
  - "getCompanyReportCard with cache-through to companyStats (7-day TTL)"
  - "computeIndustryAverages with 1-hour in-memory cache"
  - "INSTITUTION_NAME_MAP for top-20 Plaid-to-CFPB name resolution"
  - "scoreConnectedInstitutions for auto-scoring user's banks"
  - "GET /api/company/[name], /api/company/suggest, /api/company/my-institutions endpoints"
affects: [05-advocacy, company-intel-ui]

tech-stack:
  added: []
  patterns: [cache-through-db, aggregation-parsing, name-resolution-with-fallback, promise-allsettled-partial-failure]

key-files:
  created:
    - finally/src/features/company-intel/lib/report-card.ts
    - finally/src/features/company-intel/lib/industry-averages.ts
    - finally/src/features/company-intel/lib/institution-map.ts
    - finally/src/features/company-intel/lib/institution-scorer.ts
    - finally/src/app/api/company/[name]/route.ts
    - finally/src/app/api/company/suggest/route.ts
    - finally/src/app/api/company/my-institutions/route.ts
    - finally/tests/company-intel/report-card.test.ts
    - finally/tests/company-intel/industry-averages.test.ts
    - finally/tests/company-intel/institution-scorer.test.ts
  modified: []

key-decisions:
  - "Case-insensitive hardcoded map + suggestCompany API fallback for Plaid-to-CFPB name resolution"
  - "Promise.allSettled with try/catch inside map to preserve cfpbName on report card fetch failure"
  - "_resetCache export for testing in-memory TTL cache without test coupling"

patterns-established:
  - "Cache-through: check DB first (7-day TTL), fall back to API, upsert result"
  - "Partial failure tolerance: Promise.allSettled so one bank's failure doesn't block others"
  - "Response bucket parsing: map CFPB company_response keys to typed breakdown via string matching"

requirements-completed: [COMPANY-01, COMPANY-02, COMPANY-03, COMPANY-04]

duration: 5min
completed: 2026-03-16
---

# Phase 04 Plan 02: Company Intelligence Summary

**CFPB report card generator with cache-through, industry comparison, top-20 institution name mapping, and auto-scoring of connected banks**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-16T05:50:48Z
- **Completed:** 2026-03-16T05:55:45Z
- **Tasks:** 2
- **Files modified:** 10

## Accomplishments
- getCompanyReportCard parses CFPB aggregation buckets into typed report cards with response breakdown, top products/issues, and timely response rates
- Cache-through pattern prevents excessive CFPB API calls (7-day TTL in companyStats, 1-hour in-memory for industry averages)
- Institution name map covers top 20 US banks with case-insensitive lookup and suggestCompany API fallback
- scoreConnectedInstitutions auto-scores all user's Plaid-linked banks with partial failure tolerance
- Three API endpoints: company lookup, autocomplete, and user's institution scores

## Task Commits

Each task was committed atomically:

1. **Task 1: Report card, industry averages, and institution mapping**
   - `b15ee00` (test) - failing tests for report card and industry averages
   - `0358f23` (feat) - implement report card, industry averages, and institution map
2. **Task 2: Institution auto-scorer and API endpoints**
   - `328c9b0` (test) - failing tests for institution scorer
   - `43d58a9` (feat) - implement institution scorer and company API endpoints

## Files Created/Modified
- `finally/src/features/company-intel/lib/report-card.ts` - getCompanyReportCard with cache-through and CFPB aggregation parsing
- `finally/src/features/company-intel/lib/industry-averages.ts` - computeIndustryAverages and computeCompanyComparison
- `finally/src/features/company-intel/lib/institution-map.ts` - INSTITUTION_NAME_MAP (top 20) and resolveCfpbName
- `finally/src/features/company-intel/lib/institution-scorer.ts` - scoreConnectedInstitutions with Promise.allSettled
- `finally/src/app/api/company/[name]/route.ts` - GET report card by company name
- `finally/src/app/api/company/suggest/route.ts` - GET company name autocomplete
- `finally/src/app/api/company/my-institutions/route.ts` - GET scores for user's connected banks
- `finally/tests/company-intel/report-card.test.ts` - 3 tests: cache hit, cache miss, zero complaints
- `finally/tests/company-intel/industry-averages.test.ts` - 4 tests: averages, empty table, comparison math
- `finally/tests/company-intel/institution-scorer.test.ts` - 3 tests: resolved names, partial failures, empty

## Decisions Made
- Case-insensitive hardcoded map + suggestCompany API fallback for Plaid-to-CFPB name resolution (balances speed for known banks with coverage for unknowns)
- Promise.allSettled with try/catch inside map function to preserve cfpbName even when report card fetch fails
- Exported _resetCache for testing to avoid in-memory cache state leaking between test cases

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed cfpbName lost on report card fetch failure**
- **Found during:** Task 2 (institution-scorer)
- **Issue:** Promise.allSettled rejection handler couldn't access the resolved cfpbName since it was computed inside the same promise
- **Fix:** Wrapped getCompanyReportCard in try/catch inside the map function so cfpbName is preserved on failure
- **Files modified:** finally/src/features/company-intel/lib/institution-scorer.ts
- **Verification:** institution-scorer.test.ts partial failure test passes with cfpbName intact
- **Committed in:** 43d58a9

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Essential fix for correct partial failure handling. No scope creep.

## Issues Encountered
- In-memory cache in industry-averages persisted between test cases causing false assertion. Added _resetCache export called in beforeEach.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Company intelligence backend complete, ready for UI integration (04-03)
- Report card data shape finalized for frontend consumption
- All 10 tests passing across 3 test files

---
*Phase: 04-intelligence*
*Completed: 2026-03-16*
