---
phase: 04-intelligence
verified: 2026-03-16T02:10:00Z
status: gaps_found
score: 8/10 must-haves verified
gaps:
  - truth: "User receives in-app alerts when misbehavior is detected with clear explanation of the issue"
    status: failed
    reason: "IssueBanner component exists and correctly fetches from /api/detection, but is never imported or rendered on the dashboard home page (src/app/(auth)/dashboard/page.tsx). The banner is an orphaned artifact."
    artifacts:
      - path: "finally/src/features/detection/components/IssueBanner.tsx"
        issue: "Component exists and is substantive (65 lines, proper fetch + conditional render), but has zero import sites in any page"
      - path: "finally/src/app/(auth)/dashboard/page.tsx"
        issue: "Dashboard home page does not import IssueBanner — no reference to detection alerts exists anywhere on the main dashboard"
    missing:
      - "Import IssueBanner in src/app/(auth)/dashboard/page.tsx and render it in the page JSX (e.g., before or after the welcome header)"
  - truth: "Report card compares company metrics against industry averages from companyStats table (cache-through works)"
    status: partial
    reason: "The cache-through upsert in getCompanyReportCard uses onConflictDoUpdate targeting companyStats.companyName, but companyStats.companyName has only a regular index — not a uniqueIndex. PostgreSQL requires a unique constraint as the conflict target. The upsert will throw a runtime error and silently fail (caught by try/catch), meaning the 7-day cache is never written. Every request re-fetches from the CFPB API."
    artifacts:
      - path: "finally/src/shared/db/schema/cfpb.ts"
        issue: "companyStats table uses index('company_name_idx') on companyName — not uniqueIndex. No unique constraint exists for the onConflict target."
      - path: "finally/src/features/company-intel/lib/report-card.ts"
        issue: "Line 188: .onConflictDoUpdate({ target: companyStats.companyName, ... }) will fail at runtime because companyName has no unique constraint. Wrapped in try/catch so it silently degrades."
    missing:
      - "Change index('company_name_idx').on(table.companyName) to uniqueIndex('company_name_idx').on(table.companyName) in src/shared/db/schema/cfpb.ts and generate a migration"
human_verification:
  - test: "Visit /dashboard (home) and check for IssueBanner alert"
    expected: "After gap fix: an amber/red banner appears near the top of the dashboard when detected issues exist, linking to /dashboard/issues"
    why_human: "Requires active session, connected accounts with detectable issues, and visual confirmation of banner placement"
  - test: "Visit /dashboard/company, search 'Chase', select from autocomplete"
    expected: "Full report card appears with complaint volume, timely response %, dispute rate %, response breakdown bars, top products/issues tags, and industry comparison section"
    why_human: "Visual layout, bar chart proportions, and industry comparison correctness require human review"
  - test: "Click 'Run Detection' on /dashboard/issues"
    expected: "Loading spinner appears, then issues list refreshes (may show empty state if sandbox data has no fee patterns)"
    why_human: "Requires sandbox transaction data and real API/DB interaction"
---

# Phase 4: Intelligence Verification Report

**Phase Goal:** Users see their financial institutions held accountable -- misbehavior in their accounts is detected and every company gets a public complaint report card
**Verified:** 2026-03-16T02:10:00Z
**Status:** gaps_found
**Re-verification:** No -- initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Fee detector flags excessive fees from Plaid BANK_FEES transactions against configurable thresholds | VERIFIED | `fee-detector.ts`: filters categoryPrimary=BANK_FEES, groups by month, checks monthly total >$100, individual overdraft >$35, count >3/month. 6 unit tests passing. |
| 2 | Rate detector identifies unfavorable interest charges by comparing to market averages | VERIFIED | `rate-detector.ts`: filters categoryDetailed=BANK_FEES_INTEREST_CHARGE, estimates annualized rate, flags >avgCreditCardApr (23%). 5 unit tests passing. |
| 3 | Suspicious pattern detector finds duplicate billing and unauthorized charges | VERIFIED | `suspicious-detector.ts`: Map-based duplicate detection (same merchant+amount within 3 days), exclude-self merchant average for >3x outlier detection. 5 unit tests passing. |
| 4 | Compliance detector cross-references institutions against nonbank registry enforcement actions | VERIFIED | `compliance-detector.ts`: queries nonbankRegistry in buildDetectorContext, checks enforcementSet, FDCPA debt collection pattern (>=3 small debits from same source). Uses "potential concern" framing, never "violation". 5 unit tests passing. |
| 5 | Detection engine orchestrates all detectors and persists deduplicated issues | VERIFIED | `detection-engine.ts`: calls getTransactions+getAccountsGroupedByInstitution+buildDetectorContext in parallel, runs ALL_DETECTORS array, calls persistNewIssues with SHA-256 fingerprint. onConflictDoNothing on unique fingerprint index. |
| 6 | API endpoint returns detected issues for authenticated user | VERIFIED | `GET /api/detection`: auth check via auth(), getIssuesForUser with status/severity/type/limit/offset params, optional counts via ?counts=true. PATCH handler for issue dismiss added. |
| 7 | User receives in-app alerts when misbehavior is detected (DETECT-05) | FAILED | `IssueBanner.tsx` exists (65 lines, fetches /api/detection, conditional render by counts.new > 0, severity-colored backgrounds, links to /dashboard/issues) but is NOT imported or rendered anywhere. Dashboard home page (`src/app/(auth)/dashboard/page.tsx`) has no reference to it. |
| 8 | User can view all detected issues in a prioritized dashboard sorted by severity and recency | VERIFIED | `IssuesDashboard.tsx` (221 lines): fetches /api/detection, sorts high>medium>low then detectedAt DESC, severity/type/status filter dropdowns, Run Detection button (POST /api/detection/run), empty state with shield icon, loading skeleton. Page at /dashboard/issues wraps it. 5 unit tests passing. |
| 9 | User can search for any company and see its CFPB complaint report card | VERIFIED | `CompanySearch.tsx` (114 lines): debounced 300ms, fetches /api/company/suggest, dropdown selection calls onSelect. `ReportCard.tsx` (344 lines): fetches /api/company/[name], displays metrics with industry comparison bars, response breakdown, top products/issues. CompanyPage wires them together. |
| 10 | User's connected institutions show their CFPB scores automatically | VERIFIED | `InstitutionScores.tsx` (145 lines): fetches /api/company/my-institutions, renders cards with complaint count, timely %, industry comparison badge, "View full report" button. Empty state when no institutions. Handles null reportCard ("No CFPB data available"). |

**Score:** 8/10 truths verified (DETECT-05 failed, COMPANY-03 cache-through partially broken)

---

### Required Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `finally/src/shared/db/schema/detection.ts` | VERIFIED | `detectedIssues` table: id, userId, type, severity, status, title, description, evidence (jsonb), estimatedImpact, regulation, institutionName, fingerprint (unique), detectedAt, viewedAt, createdAt. 4 indexes + uniqueIndex on fingerprint. |
| `finally/src/features/detection/lib/types.ts` | VERIFIED | Exports: DetectedIssue, TransactionEvidence, AccountInfo, DetectorContext, Detector, IssueType, Severity, IssueStatus, DEFAULT_CONTEXT. All detector files import from here. |
| `finally/src/features/detection/lib/detectors/fee-detector.ts` | VERIFIED | Exports detectExcessiveFees (Detector). 102 lines. Pure function, no DB/API. |
| `finally/src/features/detection/lib/detectors/rate-detector.ts` | VERIFIED | Exports detectUnfavorableRates (Detector). Pure function. |
| `finally/src/features/detection/lib/detectors/suspicious-detector.ts` | VERIFIED | Exports detectSuspiciousPatterns (Detector). Exclude-self average logic. |
| `finally/src/features/detection/lib/detectors/compliance-detector.ts` | VERIFIED | Exports detectComplianceFlags (Detector). Educational framing confirmed. |
| `finally/src/features/detection/lib/detectors/index.ts` | VERIFIED | Re-exports all 4 detectors. Exports ALL_DETECTORS array. |
| `finally/src/features/detection/lib/detection-engine.ts` | VERIFIED | Exports runDetection. Wired to getTransactions, getAccountsGroupedByInstitution, nonbankRegistry, ALL_DETECTORS, persistNewIssues. |
| `finally/src/features/detection/lib/detection-queries.ts` | VERIFIED | Exports getIssuesForUser, persistNewIssues, updateIssueStatus, getIssueCounts, generateFingerprint. ON CONFLICT DO NOTHING confirmed. |
| `finally/src/app/api/detection/route.ts` | VERIFIED | GET (filtered issues + optional counts) + PATCH (status update) handlers. Auth checked. |
| `finally/src/app/api/detection/run/route.ts` | VERIFIED | POST handler calling runDetection(userId). |
| `finally/src/features/company-intel/lib/report-card.ts` | VERIFIED (with caveat) | Exports getCompanyReportCard, CompanyReportCard. CFPB aggregation parsing, cache-through logic, industry comparison. Cache write silently fails due to schema bug (see gaps). |
| `finally/src/features/company-intel/lib/industry-averages.ts` | VERIFIED | Exports computeIndustryAverages, computeCompanyComparison, IndustryAverages. 1-hour in-memory TTL cache. Queries companyStats table. |
| `finally/src/features/company-intel/lib/institution-map.ts` | VERIFIED | Exports INSTITUTION_NAME_MAP (top-20 banks), resolveCfpbName. Case-insensitive lookup with suggestCompany fallback. |
| `finally/src/features/company-intel/lib/institution-scorer.ts` | VERIFIED | Exports scoreConnectedInstitutions, InstitutionScore. Queries plaidItems. Promise.allSettled for partial failure. |
| `finally/src/app/api/company/[name]/route.ts` | VERIFIED | GET handler, auth check, getCompanyReportCard call, 404 on zero complaints. |
| `finally/src/app/api/company/suggest/route.ts` | VERIFIED | GET handler with q param. |
| `finally/src/app/api/company/my-institutions/route.ts` | VERIFIED | GET handler, auth check, scoreConnectedInstitutions. |
| `finally/src/features/detection/components/IssuesDashboard.tsx` | VERIFIED | 221 lines (>60 min). Fetches /api/detection. Severity sort. Filters. Run Detection button. |
| `finally/src/features/detection/components/IssueCard.tsx` | VERIFIED | 181 lines (>30 min). Severity badge, evidence expansion, dismiss via PATCH. |
| `finally/src/features/detection/components/IssueBanner.tsx` | ORPHANED | 65 lines, substantive implementation. Fetches /api/detection?counts=true. But zero import sites. Not wired to any page. |
| `finally/src/features/company-intel/components/CompanySearch.tsx` | VERIFIED | 114 lines (>30 min). Debounced autocomplete. Fetches /api/company/suggest. |
| `finally/src/features/company-intel/components/ReportCard.tsx` | VERIFIED | 344 lines (>60 min). Fetches /api/company/[name]. All required metrics, breakdown bars, industry comparison. |
| `finally/src/features/company-intel/components/InstitutionScores.tsx` | VERIFIED | 145 lines (>30 min). Fetches /api/company/my-institutions. Empty state. View report link. |
| `finally/src/app/(auth)/dashboard/issues/page.tsx` | VERIFIED | Server component wrapping IssuesDashboard. Auth redirect. |
| `finally/src/app/(auth)/dashboard/company/page.tsx` | VERIFIED | Client component with CompanySearch + ReportCard + InstitutionScores wired together. |

---

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `detection-engine.ts` | `plaid-transactions.ts` | `getTransactions(userId)` | WIRED | Line 3 import + line 61 call |
| `detection-engine.ts` | `detection-queries.ts` | `persistNewIssues` | WIRED | Line 6 import + line 81 call |
| `compliance-detector.ts` (via engine) | `cfpb.ts nonbankRegistry` | nonbankRegistry query | WIRED | engine.ts line 2 import + line 19 query |
| `report-card.ts` | `cfpb-client.ts` | `getCompanyAggregations` | WIRED | Line 8 import + line 159 call |
| `report-card.ts` | `cfpb.ts companyStats` | companyStats cache | WIRED (degraded) | DB read works; upsert silently fails (no unique constraint on companyName) |
| `institution-scorer.ts` | `plaid.ts plaidItems` | plaidItems query | WIRED | Line 7 import + line 30 query |
| `IssuesDashboard.tsx` | `/api/detection` | fetch for issues data | WIRED | Line 41 fetch call |
| `CompanySearch.tsx` | `/api/company/suggest` | fetch for autocomplete | WIRED | Line 38 fetch call |
| `ReportCard.tsx` | `/api/company/[name]` | fetch for report card | WIRED | Line 54 fetch call |
| `plaid-webhooks.ts` | `detection-engine.ts` | `runDetection` after sync | WIRED | Line 5 import + line 91 fire-and-forget call |
| `IssueBanner.tsx` | `/api/detection` | fetch for alert counts | WIRED internally | Component has the fetch — but IssueBanner is never mounted anywhere |
| `dashboard/page.tsx` | `IssueBanner.tsx` | render on dashboard home | NOT WIRED | No import or JSX reference in the page file |

---

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| DETECT-01 | 04-01 | System scans transactions for excessive fees | SATISFIED | fee-detector.ts: BANK_FEES filtering, monthly total, overdraft, frequency checks. 6 tests pass. |
| DETECT-02 | 04-01 | System analyzes rates against market averages | SATISFIED | rate-detector.ts: BANK_FEES_INTEREST_CHARGE, estimated annualized rate vs 23% avg. 5 tests pass. |
| DETECT-03 | 04-01 | System identifies suspicious patterns | SATISFIED | suspicious-detector.ts: duplicate charges (same merchant+amount within 3 days), unusually large (>3x exclude-self avg). 5 tests pass. |
| DETECT-04 | 04-01 | System flags potential compliance violations | SATISFIED | compliance-detector.ts: nonbankRegistry enforcement check, FDCPA debt collection pattern. Educational framing enforced. |
| DETECT-05 | 04-01, 04-03 | User receives in-app alerts when misbehavior detected | BLOCKED | IssueBanner.tsx exists and is correctly implemented but is never rendered. Dashboard home page has no alert for new issues. |
| DETECT-06 | 04-03 | User can view all detected issues in prioritized dashboard | SATISFIED | IssuesDashboard.tsx severity-sorted, filterable, with stats bar and Run Detection. At /dashboard/issues. 5 tests pass. |
| COMPANY-01 | 04-02, 04-03 | User can look up any company's CFPB report card | SATISFIED | CompanySearch + ReportCard + /api/company/[name] working. |
| COMPANY-02 | 04-02, 04-03 | Report card shows complaint volume, resolution rates, timely response, categories | SATISFIED | ReportCard.tsx: complaint count, timelyResponseRate%, disputeRate%, responseBreakdown (5 closure types with bars), top 5 products, top 5 issues. |
| COMPANY-03 | 04-02, 04-03 | Report card compares against industry averages | SATISFIED (degraded) | Industry comparison bars rendered. computeIndustryAverages reads companyStats. Cache-through upsert fails silently (no unique constraint), so comparison relies on in-memory cache only — data may stale-miss. Core comparison logic works. |
| COMPANY-04 | 04-02, 04-03 | User's connected institutions auto-scored | SATISFIED | InstitutionScores.tsx fetches /api/company/my-institutions, scoreConnectedInstitutions resolves Plaid names to CFPB names, returns report cards. |

---

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `src/app/(auth)/dashboard/page.tsx` | — | IssueBanner never imported | Blocker | DETECT-05 requirement: user never sees in-app alert for new issues |
| `src/shared/db/schema/cfpb.ts` | 37 | `index(...)` should be `uniqueIndex(...)` on companyName | Warning | Cache upsert in report-card.ts silently fails every time; 7-day TTL cache never writes; CFPB API called on every company lookup |

TypeScript errors from `npx tsc --noEmit` are pre-existing and unrelated to Phase 4:
- `src/app/(public)/chat/page.tsx:27` — pre-existing chat feature error
- `tests/data-pipeline/complaints.test.ts` — pre-existing test type errors

---

### Human Verification Required

#### 1. IssueBanner Alert Display (after gap fix)

**Test:** Log in, ensure at least one detected issue exists (run detection), then visit the main dashboard at /dashboard
**Expected:** An amber or red banner appears showing "X new issues detected" with a link to /dashboard/issues
**Why human:** Requires connected accounts with detectable transaction patterns and visual confirmation of banner render position

#### 2. Company Report Card Visual Quality

**Test:** Visit /dashboard/company, search "Bank of America", select from autocomplete dropdown
**Expected:** Full report card renders with: header (company name + complaint count), 3 metric cards (timely response, dispute rate, complaint volume with percentile), response breakdown with horizontal bars, top products/issues as badge tags, and industry comparison section with two ComparisonBar elements
**Why human:** Visual layout proportions, bar rendering, and comparison indicator colors (green/red) require human review

#### 3. Webhook-Triggered Detection

**Test:** Simulate a Plaid TRANSACTIONS/SYNC_UPDATES_AVAILABLE webhook for a connected account
**Expected:** Detection runs asynchronously (non-blocking) and new issues appear in /dashboard/issues on next refresh
**Why human:** Requires real or sandbox Plaid webhook delivery and cannot be verified from static code analysis alone

---

### Gaps Summary

Two gaps block full goal achievement:

**Gap 1 — IssueBanner orphaned (DETECT-05 BLOCKED):** The alert banner component is complete and correctly wired to the detection API, but it is never mounted in the application. The dashboard home page (`src/app/(auth)/dashboard/page.tsx`) has no import of `IssueBanner`, so users are never notified of new detected issues unless they navigate directly to `/dashboard/issues`. This is the most user-visible gap — the proactive alert mechanism is fully built but completely invisible.

Fix: One import + one JSX element in `src/app/(auth)/dashboard/page.tsx`.

**Gap 2 — companyStats cache upsert broken (COMPANY-03 degraded):** The `companyStats` schema declares `companyName` with a regular `index`, but `getCompanyReportCard` uses `onConflictDoUpdate({ target: companyStats.companyName })` which requires a unique constraint. The upsert throws a database error on every cache-write attempt, caught silently by the surrounding `try/catch`. As a result, the 7-day TTL cache is never populated and every company lookup re-fetches from the CFPB API. Industry comparisons still work (they query whatever rows exist), but the cache optimization is dead. Report cards remain functional — just slow.

Fix: Change `index(...)` to `uniqueIndex(...)` for `company_name_idx` in `src/shared/db/schema/cfpb.ts` and generate a migration.

These gaps are independent and small. All 41 unit tests pass (31 detection + 10 company-intel). All backend detection logic is substantive and correct.

---

_Verified: 2026-03-16T02:10:00Z_
_Verifier: Claude (gsd-verifier)_
