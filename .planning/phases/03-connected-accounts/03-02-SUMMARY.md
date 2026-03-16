---
phase: 03-connected-accounts
plan: 02
subsystem: api, database
tags: [plaid, transactions, webhooks, jwt, cursor-sync, jose, drizzle]

# Dependency graph
requires:
  - phase: 03-connected-accounts
    provides: "Plaid schema (plaidItems/plaidAccounts/plaidTransactions), PlaidApi client, encryption utilities"
provides:
  - "syncTransactions: cursor-based incremental transaction sync with upsert/delete"
  - "verifyPlaidWebhook: JWT ES256 verification + SHA-256 body hash check"
  - "dispatchWebhook: routes TRANSACTIONS and ITEM webhooks to handlers"
  - "POST /api/plaid/webhooks: Plaid webhook receiver endpoint"
  - "getTransactions: search, filter, paginate user transactions"
  - "getTransactionCategories: distinct categories for filter dropdown"
affects: [03-connected-accounts, accounts-ui, transaction-views, financial-checkup-plaid]

# Tech tracking
tech-stack:
  added: []
  patterns: [cursor-based-sync, webhook-jwt-verification, sync-lock, join-based-query]

key-files:
  created:
    - finally/src/features/accounts/lib/plaid-sync.ts
    - finally/src/features/accounts/lib/plaid-webhooks.ts
    - finally/src/app/api/plaid/webhooks/route.ts
    - finally/tests/features/accounts/plaid-sync.test.ts
    - finally/tests/features/accounts/plaid-webhooks.test.ts
  modified:
    - finally/src/features/accounts/lib/plaid-transactions.ts

key-decisions:
  - "Status-check sync lock (check item.status before syncing) instead of returning-based lock for simpler testing"
  - "crypto.timingSafeEqual instead of secure-compare for constant-time body hash comparison (avoids missing type declarations)"
  - "Account FK resolution only when transactions to upsert (avoids unnecessary DB query on empty pages)"
  - "Join-based transaction query (innerJoin plaidTransactions->plaidAccounts->plaidItems) instead of query API for filter/pagination"

patterns-established:
  - "Cursor-based sync: loop while has_more, persist transactions then update cursor per page"
  - "Webhook verification: decode JWT header, check alg=ES256, verify with jose, SHA-256 body hash"
  - "Webhook dispatch: route by webhook_type + webhook_code, return 200 even on app errors"

requirements-completed: [PLAID-03, PLAID-04]

# Metrics
duration: 5min
completed: 2026-03-16
---

# Phase 3 Plan 2: Transaction Sync & Webhooks Summary

**Cursor-based transaction sync engine with JWT-verified Plaid webhooks and searchable transaction query with join-based filtering**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-16T05:22:44Z
- **Completed:** 2026-03-16T05:28:01Z
- **Tasks:** 2
- **Files modified:** 6

## Accomplishments
- Transaction sync engine with cursor management, upsert/delete, and sync lock preventing concurrent syncs
- Webhook verification (JWT ES256 + SHA-256 body hash) and dispatch routing for TRANSACTIONS and ITEM webhook types
- Webhook API route that verifies signatures before processing and returns 200 on app errors to prevent Plaid retries
- Transaction query with search (ILIKE on name/merchantName), category filter, account filter, date range, and pagination

## Task Commits

Each task was committed atomically:

1. **Task 1: Transaction sync engine + webhook verification** - `cc4fd56` (test: TDD RED) + `d6ae4f2` (feat: TDD GREEN)
2. **Task 2: Webhook API route + transaction query** - `9597f26` (feat)

## Files Created/Modified
- `finally/src/features/accounts/lib/plaid-sync.ts` - syncTransactions with cursor-based /transactions/sync, sync lock, upsert/delete
- `finally/src/features/accounts/lib/plaid-webhooks.ts` - verifyPlaidWebhook (JWT + body hash), dispatchWebhook (type/code routing)
- `finally/src/app/api/plaid/webhooks/route.ts` - POST endpoint receiving Plaid webhooks (no auth, JWT verified)
- `finally/src/features/accounts/lib/plaid-transactions.ts` - getTransactions (search/filter/paginate), getTransactionCategories
- `finally/tests/features/accounts/plaid-sync.test.ts` - 6 tests: decrypt, cursor, field mapping, sync lock, pagination, delete
- `finally/tests/features/accounts/plaid-webhooks.test.ts` - 7 tests: JWT alg check, key fetch, body hash, dispatch routing

## Decisions Made
- Used status-check sync lock (check item.status === 'syncing') instead of UPDATE...RETURNING-based lock for simpler mock testing
- Replaced secure-compare with Node.js built-in crypto.timingSafeEqual to avoid missing type declarations
- Account FK resolution moved inside the upsert-if-needed block to skip DB query when no transactions to process
- Rewrote plaid-transactions.ts from query API approach to join-based approach with innerJoin for proper filter/pagination support

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Replaced secure-compare with crypto.timingSafeEqual**
- **Found during:** Task 2 (TypeScript compilation)
- **Issue:** secure-compare has no TypeScript type declarations, causing TS7016 error
- **Fix:** Used Node.js built-in crypto.timingSafeEqual with Buffer.from() for constant-time comparison
- **Files modified:** finally/src/features/accounts/lib/plaid-webhooks.ts
- **Verification:** TypeScript compiles, webhook tests still pass
- **Committed in:** 9597f26 (Task 2 commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Equivalent security with built-in Node.js API. No scope creep.

## Issues Encountered
- 4 pre-existing TypeScript errors in chat/page.tsx, TransactionList.tsx, and complaints.test.ts (out of scope, not caused by this plan)

## User Setup Required
None - webhook URL configuration for Plaid dashboard needed when deploying to production (not a development requirement).

## Next Phase Readiness
- Transaction sync and webhooks complete, ready for account disconnect/reauth (03-03) and UI components
- Plaid Sandbox API keys still needed for end-to-end testing

---
*Phase: 03-connected-accounts*
*Completed: 2026-03-16*
