---
phase: 03-connected-accounts
plan: 01
subsystem: database, api
tags: [plaid, drizzle, encryption, aes-256-gcm, bank-accounts, plaid-link]

# Dependency graph
requires:
  - phase: 01-foundation
    provides: "AES-256-GCM encryption utilities, Drizzle ORM + Neon Postgres, NextAuth sessions"
provides:
  - "plaidItems, plaidAccounts, plaidTransactions Drizzle tables"
  - "PlaidApi singleton client"
  - "createLinkToken, exchangePublicToken, getAccountsGroupedByInstitution functions"
  - "POST /api/plaid/link-token and /api/plaid/exchange routes"
affects: [03-connected-accounts, plaid-sync, plaid-webhooks, accounts-ui]

# Tech tracking
tech-stack:
  added: [plaid@41.x, react-plaid-link@3.x, jose@5.x, secure-compare]
  patterns: [plaid-client-singleton, encrypt-before-store, auth-gated-api-routes]

key-files:
  created:
    - finally/src/shared/db/schema/plaid.ts
    - finally/src/features/accounts/lib/plaid-client.ts
    - finally/src/features/accounts/lib/plaid-link.ts
    - finally/src/app/api/plaid/link-token/route.ts
    - finally/src/app/api/plaid/exchange/route.ts
    - finally/tests/features/accounts/plaid-link.test.ts
    - finally/tests/features/accounts/accounts-list.test.ts
  modified:
    - finally/src/shared/db/index.ts

key-decisions:
  - "Drizzle relations defined for plaidItems->plaidAccounts->plaidTransactions enabling query API with nested includes"
  - "Four indexes on plaidTransactions (accountId, date, category, merchant) for query performance"
  - "Access token kept plaintext in memory for accountsGet call, only encrypted when written to DB"

patterns-established:
  - "Plaid client singleton: import from @/features/accounts/lib/plaid-client"
  - "Encrypt-before-store: encrypt(accessToken) before DB insert, decrypt() when making API calls"
  - "Auth-gated Plaid routes: all /api/plaid/* routes check session.user.id"

requirements-completed: [PLAID-01, PLAID-02]

# Metrics
duration: 3min
completed: 2026-03-16
---

# Phase 3 Plan 1: Plaid Infrastructure Summary

**Plaid SDK integration with encrypted access token storage, 3-table Drizzle schema, and auth-gated link/exchange API routes**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-16T05:17:33Z
- **Completed:** 2026-03-16T05:20:27Z
- **Tasks:** 2
- **Files modified:** 9

## Accomplishments
- Three Drizzle tables (plaidItems, plaidAccounts, plaidTransactions) with proper FKs, cascades, and indexes
- PlaidApi singleton client configured from env vars (sandbox/production)
- Link token creation, public token exchange with AES-256-GCM encrypted storage, and account grouping by institution
- Auth-gated API routes for link-token creation and public token exchange

## Task Commits

Each task was committed atomically:

1. **Task 1: Plaid DB schema + client + link/exchange library** - `fa6b3dc` (test: TDD RED) + `c803662` (feat: TDD GREEN)
2. **Task 2: Link token and exchange API routes** - `b0c5c55` (feat)

## Files Created/Modified
- `finally/src/shared/db/schema/plaid.ts` - plaidItems, plaidAccounts, plaidTransactions Drizzle tables with relations
- `finally/src/shared/db/index.ts` - Added plaidSchema import and spread
- `finally/src/features/accounts/lib/plaid-client.ts` - Singleton PlaidApi client
- `finally/src/features/accounts/lib/plaid-link.ts` - createLinkToken, exchangePublicToken, getAccountsGroupedByInstitution
- `finally/src/app/api/plaid/link-token/route.ts` - POST endpoint for link token creation
- `finally/src/app/api/plaid/exchange/route.ts` - POST endpoint for public token exchange
- `finally/tests/features/accounts/plaid-link.test.ts` - 4 tests for link token and exchange
- `finally/tests/features/accounts/accounts-list.test.ts` - 2 tests for account grouping

## Decisions Made
- Drizzle relations defined for plaidItems->plaidAccounts->plaidTransactions enabling query API with nested includes
- Four indexes on plaidTransactions (accountId, date, category, merchant) for query performance on future transaction views
- Access token kept plaintext in memory during exchangePublicToken for the accountsGet call, only encrypted when written to DB

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed vi.mock hoisting in accounts-list.test.ts**
- **Found during:** Task 1 (TDD GREEN phase)
- **Issue:** `mockQuery` variable used inside `vi.mock` factory was not accessible due to mock hoisting
- **Fix:** Used `vi.hoisted()` to create the mock function before the factory runs
- **Files modified:** `finally/tests/features/accounts/accounts-list.test.ts`
- **Verification:** All 6 tests pass
- **Committed in:** c803662 (Task 1 GREEN commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Test mock hoisting fix was necessary for test correctness. No scope creep.

## Issues Encountered
- 4 pre-existing TypeScript errors in chat/page.tsx and complaints.test.ts (out of scope, not caused by this plan)

## User Setup Required
None - Plaid API keys (PLAID_CLIENT_ID, PLAID_SECRET, PLAID_ENV) noted as blocker in STATE.md since Phase 2.

## Next Phase Readiness
- Plaid infrastructure complete, ready for transaction sync (03-02), webhooks (03-03), and UI components
- Plaid Sandbox API keys still needed for end-to-end testing

## Self-Check: PASSED

All 7 created files verified present. All 3 commits (fa6b3dc, c803662, b0c5c55) verified in git log.

---
*Phase: 03-connected-accounts*
*Completed: 2026-03-16*
