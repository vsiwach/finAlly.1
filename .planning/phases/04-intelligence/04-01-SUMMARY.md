---
phase: 04-intelligence
plan: 01
subsystem: detection
tags: [pattern-detection, rules-engine, bank-fees, compliance, fdcpa, cfpb]

requires:
  - phase: 03-connected-accounts
    provides: "Plaid transaction data, account grouping, institution names"
provides:
  - "Four pure-function rule detectors (fees, rates, suspicious, compliance)"
  - "Detection engine orchestrator with 90-day lookback"
  - "Fingerprint-based issue deduplication"
  - "detected_issues DB schema with indexes"
  - "GET /api/detection and POST /api/detection/run endpoints"
affects: [04-intelligence, 05-advocacy, detection-ui]

tech-stack:
  added: []
  patterns: [pure-function-detectors, fingerprint-deduplication, detector-context-pattern]

key-files:
  created:
    - finally/src/shared/db/schema/detection.ts
    - finally/src/features/detection/lib/types.ts
    - finally/src/features/detection/lib/detectors/fee-detector.ts
    - finally/src/features/detection/lib/detectors/rate-detector.ts
    - finally/src/features/detection/lib/detectors/suspicious-detector.ts
    - finally/src/features/detection/lib/detectors/compliance-detector.ts
    - finally/src/features/detection/lib/detectors/index.ts
    - finally/src/features/detection/lib/detection-engine.ts
    - finally/src/features/detection/lib/detection-queries.ts
    - finally/src/app/api/detection/route.ts
    - finally/src/app/api/detection/run/route.ts
    - finally/tests/detection/fee-detector.test.ts
    - finally/tests/detection/rate-detector.test.ts
    - finally/tests/detection/suspicious-detector.test.ts
    - finally/tests/detection/compliance-detector.test.ts
    - finally/tests/detection/detection-queries.test.ts
  modified:
    - finally/src/shared/db/index.ts

key-decisions:
  - "Exclude-self average for unusually large transaction detection to avoid outlier bias"
  - "Educational framing in compliance detector: 'potential concern' never 'violation'"
  - "SHA-256 fingerprint from sorted evidence IDs + type for deduplication"

patterns-established:
  - "Detector pattern: pure functions taking (transactions, accounts, context) => DetectedIssue[]"
  - "DetectorContext: injectable industry averages + enforcement entities for testability"
  - "Fingerprint deduplication: ON CONFLICT DO NOTHING on unique fingerprint column"

requirements-completed: [DETECT-01, DETECT-02, DETECT-03, DETECT-04, DETECT-05]

duration: 4min
completed: 2026-03-16
---

# Phase 4 Plan 1: Detection Engine Summary

**Four pure-function misbehavior detectors (fees, rates, suspicious, compliance) with fingerprint-deduplicated persistence and REST API**

## Performance

- **Duration:** 4 min
- **Started:** 2026-03-16T05:51:06Z
- **Completed:** 2026-03-16T05:56:05Z
- **Tasks:** 2
- **Files modified:** 17

## Accomplishments
- Four rule detectors as pure functions: excessive fees (>$100/month, >$35 overdraft, >3/month), unfavorable rates (estimated effective cost vs 23% market avg), suspicious patterns (duplicate charges within 3 days, >3x merchant avg), compliance flags (enforcement entity cross-ref, FDCPA debt collection patterns)
- Detection engine orchestrates all detectors with 90-day lookback, fetches transactions and accounts, persists deduplicated issues
- SHA-256 fingerprint deduplication prevents duplicate issue creation across detection runs
- REST API: GET /api/detection (filtered issue retrieval) and POST /api/detection/run (on-demand scan)
- 26 unit tests passing with fixture data (no DB/API calls in tests)

## Task Commits

Each task was committed atomically:

1. **Task 1: Detection schema, types, and four rule detectors**
   - `0cc4554` (test: RED phase - failing tests)
   - `d770470` (feat: GREEN phase - implementation passing all tests)
2. **Task 2: Detection engine, queries, and API endpoint** - `42ad3e6` (feat)

## Files Created/Modified
- `finally/src/shared/db/schema/detection.ts` - detectedIssues table with fingerprint uniqueness, indexes on userId/status/severity/type
- `finally/src/features/detection/lib/types.ts` - DetectedIssue, Detector, DetectorContext, AccountInfo, TransactionEvidence types
- `finally/src/features/detection/lib/detectors/fee-detector.ts` - BANK_FEES monthly total, overdraft, frequency detection
- `finally/src/features/detection/lib/detectors/rate-detector.ts` - Interest charge vs credit balance effective rate estimation
- `finally/src/features/detection/lib/detectors/suspicious-detector.ts` - Duplicate charge and outlier amount detection
- `finally/src/features/detection/lib/detectors/compliance-detector.ts` - Enforcement entity and FDCPA debt pattern detection
- `finally/src/features/detection/lib/detectors/index.ts` - Re-exports and ALL_DETECTORS array
- `finally/src/features/detection/lib/detection-engine.ts` - Orchestrator: fetches data, runs detectors, persists results
- `finally/src/features/detection/lib/detection-queries.ts` - DB queries: getIssuesForUser, persistNewIssues, updateIssueStatus, getIssueCounts
- `finally/src/app/api/detection/route.ts` - GET endpoint with status/severity/type/counts filters
- `finally/src/app/api/detection/run/route.ts` - POST endpoint triggering on-demand detection
- `finally/src/shared/db/index.ts` - Added detection schema to Drizzle db instance

## Decisions Made
- Exclude-self average for unusually large transaction detection: computing merchant average without the current transaction prevents outlier from skewing its own baseline
- Educational framing in compliance detector: uses "potential concern" and "worth reviewing" language, never "violation" -- consistent with advocacy-not-advice positioning
- SHA-256 fingerprint from JSON of sorted evidence transaction IDs + issue type ensures deterministic deduplication across runs

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed outlier bias in unusually large transaction detection**
- **Found during:** Task 1 (suspicious-detector GREEN phase)
- **Issue:** Average calculation included the outlier transaction itself, making 200 < 3x87.5 when it should be 200 > 3x50
- **Fix:** Compute per-merchant average excluding the current transaction being evaluated
- **Files modified:** finally/src/features/detection/lib/detectors/suspicious-detector.ts
- **Verification:** Test passes: 200 > 3x50 correctly flagged
- **Committed in:** d770470 (Task 1 commit)

---

**Total deviations:** 1 auto-fixed (1 bug fix)
**Impact on plan:** Essential correctness fix for outlier detection. No scope creep.

## Issues Encountered
None beyond the auto-fixed deviation above.

## User Setup Required
None - no external service configuration required. Detection runs against existing Plaid transaction data.

## Next Phase Readiness
- Detection backend complete, ready for UI integration (detection dashboard, issue cards)
- Detection can be triggered on-demand via POST /api/detection/run
- Future: could add scheduled detection runs via Vercel cron

---
*Phase: 04-intelligence*
*Completed: 2026-03-16*
