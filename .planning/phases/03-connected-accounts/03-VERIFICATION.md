---
phase: 03-connected-accounts
verified: 2026-03-16T01:35:00Z
status: gaps_found
score: 7/8 must-haves verified
re_verification: false
gaps:
  - truth: "System syncs transactions incrementally using cursor-based /transactions/sync"
    status: partial
    reason: "onConflictDoUpdate in plaid-sync.ts uses `set: { field: undefined as any }` which Drizzle ORM silently ignores — modified transactions from Plaid are NOT updated in the database. Only INSERT (new transactions) works correctly. Tests mock the DB layer and do not catch this."
    artifacts:
      - path: "finally/src/features/accounts/lib/plaid-sync.ts"
        issue: "Lines 94-105: all set values are `undefined as any`. Drizzle skips undefined values, so the ON CONFLICT DO UPDATE clause updates nothing. Correct pattern requires sql`excluded.field` references."
    missing:
      - "Replace `undefined as any` values in onConflictDoUpdate set clause with `sql`${plaidTransactions.plaidTransactionId}`` excluded references. Correct Drizzle pattern: `set: { amount: sql`excluded.amount`, date: sql`excluded.date`, ... }`"
human_verification:
  - test: "Connect bank account via Plaid Link (Sandbox)"
    expected: "Plaid Link modal opens, user can authenticate with user_good/pass_good, accounts appear grouped by institution"
    why_human: "Requires live Plaid Sandbox credentials and browser interaction"
  - test: "Search and filter transactions"
    expected: "Transaction list filters in real-time with 300ms debounce on search; category dropdown and date range inputs work"
    why_human: "Client-side debounce and UI interaction cannot be verified statically"
  - test: "Disconnect institution"
    expected: "Confirm dialog appears, institution and all accounts/transactions disappear after disconnect"
    why_human: "Requires browser interaction and live data"
  - test: "Re-auth banner with login_required item"
    expected: "Amber warning banner appears with institution name and Re-authenticate button; clicking opens Plaid Link in update mode"
    why_human: "Requires triggering login_required status via webhook or direct DB update"
---

# Phase 3: Connected Accounts Verification Report

**Phase Goal:** Users can securely connect bank accounts via Plaid and see a unified view of their financial accounts and transactions
**Verified:** 2026-03-16T01:35:00Z
**Status:** gaps_found (1 functional gap + human verification required)
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #  | Truth | Status | Evidence |
|----|-------|--------|---------|
| 1  | User can connect a bank account via Plaid Link and see it stored | VERIFIED | PlaidLinkButton.tsx fetches link token, calls /api/plaid/exchange on success; exchange route calls exchangePublicToken; DB insert in plaid-link.ts confirmed |
| 2  | User can see all connected account balances grouped by institution and type | VERIFIED | AccountsList.tsx renders InstitutionGroup[] with currentBalance, availableBalance, creditLimit; accounts/page.tsx calls getAccountsGroupedByInstitution server-side |
| 3  | Plaid access tokens are encrypted at rest with AES-256-GCM before DB storage | VERIFIED | plaid-link.ts line 43: `const encryptedToken = encrypt(accessToken)` before db.insert; test "encrypts access_token before storing in DB" passes |
| 4  | System syncs transactions incrementally using cursor-based /transactions/sync | PARTIAL | syncTransactions loops with cursor, updates cursor after persist — but onConflictDoUpdate uses `undefined as any` in set clause, so modified transactions are NOT updated |
| 5  | System verifies Plaid webhook JWT signatures before processing | VERIFIED | verifyPlaidWebhook checks alg=ES256, fetches JWK, verifies with jose, SHA-256 body hash with timingSafeEqual; webhook route returns 401 on failure |
| 6  | System handles SYNC_UPDATES_AVAILABLE by triggering transaction sync | VERIFIED | dispatchWebhook in plaid-webhooks.ts: TRANSACTIONS/SYNC_UPDATES_AVAILABLE calls syncTransactions; test passes |
| 7  | System handles ITEM ERROR and PENDING_EXPIRATION by marking item as login_required | VERIFIED | dispatchWebhook sets status='login_required' for ITEM/ERROR and ITEM/PENDING_EXPIRATION; tests pass |
| 8  | User can search and browse categorized transactions | VERIFIED | TransactionList.tsx has debounced search, category dropdown, date range inputs; /api/plaid/transactions GET route wired to getTransactions with all filter params |

**Score:** 7/8 truths verified (1 partial)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `finally/src/shared/db/schema/plaid.ts` | plaidItems, plaidAccounts, plaidTransactions Drizzle tables | VERIFIED | All 3 tables with proper FKs, cascades, indexes. Relations defined. |
| `finally/src/features/accounts/lib/plaid-client.ts` | Singleton PlaidApi client | VERIFIED | Exports `plaidClient`; sandbox/production env switching |
| `finally/src/features/accounts/lib/plaid-link.ts` | createLinkToken, exchangePublicToken, getAccountsGroupedByInstitution | VERIFIED | All 3 functions substantive and correct |
| `finally/src/app/api/plaid/link-token/route.ts` | POST endpoint for link token | VERIFIED | Auth guard, calls createLinkToken, returns link_token |
| `finally/src/app/api/plaid/exchange/route.ts` | POST endpoint for token exchange + account storage | VERIFIED | Auth guard, validates body, calls exchangePublicToken |
| `finally/src/features/accounts/lib/plaid-sync.ts` | Cursor-based transaction sync | STUB (partial) | Correct structure but onConflictDoUpdate set clause is all undefined — modified transactions silently not updated |
| `finally/src/features/accounts/lib/plaid-webhooks.ts` | Webhook JWT verification and dispatch | VERIFIED | Full ES256 JWT + body hash verification; dispatchWebhook routes all required codes |
| `finally/src/app/api/plaid/webhooks/route.ts` | POST webhook endpoint | VERIFIED | Verifies JWT before processing, returns 200 even on dispatch errors |
| `finally/src/features/accounts/lib/plaid-transactions.ts` | Transaction query with search and filtering | VERIFIED | getTransactions with all filters, getTransactionCategories, TransactionRow type defined |
| `finally/src/features/accounts/components/PlaidLinkButton.tsx` | Client component wrapping usePlaidLink | VERIFIED | Fetches link token on mount, handles new connection and update-mode re-auth |
| `finally/src/features/accounts/components/AccountsList.tsx` | Grouped account balances display | VERIFIED | Cards per institution, balance display, disconnect button wired to /api/plaid/disconnect |
| `finally/src/features/accounts/components/TransactionList.tsx` | Searchable transaction table | VERIFIED | Debounced search, category/date filters, pagination, pending styling |
| `finally/src/features/accounts/components/ReauthBanner.tsx` | Re-authentication prompt banner | VERIFIED | Amber banner per login_required item with PlaidLinkButton in update mode |
| `finally/src/features/accounts/lib/plaid-disconnect.ts` | Item removal + cascade delete | VERIFIED | Auth ownership check, itemRemove, DB delete with cascade |
| `finally/src/features/accounts/lib/plaid-reauth.ts` | Update-mode link token for re-auth | VERIFIED | createUpdateLinkToken with no products array; getItemsNeedingReauth |
| `finally/src/app/(auth)/dashboard/accounts/page.tsx` | Accounts overview page | VERIFIED | Server component, calls getAccountsGroupedByInstitution + getItemsNeedingReauth, renders all components, data access explanation present |
| `finally/src/app/(auth)/dashboard/transactions/page.tsx` | Transaction history page | VERIFIED | Server component, initial server render, TransactionList with filters, empty state with PlaidLinkButton |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `api/plaid/exchange/route.ts` | `shared/lib/encryption.ts` | encrypt(access_token) before DB write | WIRED | plaid-link.ts line 43: `encrypt(accessToken)` called before insert |
| `features/accounts/lib/plaid-link.ts` | `features/accounts/lib/plaid-client.ts` | plaidClient import for API calls | WIRED | Imported at line 2; used for linkTokenCreate, itemPublicTokenExchange, accountsGet |
| `api/plaid/webhooks/route.ts` | `lib/plaid-webhooks.ts` | verifyPlaidWebhook before processing | WIRED | Line 23: `await verifyPlaidWebhook(body, plaidVerification)` before dispatch |
| `api/plaid/webhooks/route.ts` | `lib/plaid-sync.ts` | syncTransactions on SYNC_UPDATES_AVAILABLE | WIRED | Via dispatchWebhook which calls syncTransactions |
| `lib/plaid-sync.ts` | `shared/lib/encryption.ts` | decrypt(accessToken) before Plaid API call | WIRED | Line 43: `const accessToken = decrypt(encryptedAccessToken)` |
| `components/PlaidLinkButton.tsx` | `/api/plaid/link-token` | fetch POST to get link token | WIRED | Lines 31-44: fetch to /api/plaid/link-token or /api/plaid/reauth |
| `lib/plaid-disconnect.ts` | `plaidClient.itemRemove` | Plaid API call + DB cascade delete | WIRED | Line 29: `plaidClient.itemRemove({ access_token: accessToken })` |
| `lib/plaid-reauth.ts` | `plaidClient.linkTokenCreate` | Update mode with access_token (no products array) | WIRED | Lines 30-36: linkTokenCreate with access_token, no products array |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|------------|-------------|--------|---------|
| PLAID-01 | 03-01, 03-03 | User can connect bank accounts via Plaid Link with clear explanation of what data is accessed | SATISFIED | PlaidLinkButton.tsx, exchange route, data access explanation on accounts page: "FinAlly connects to your accounts read-only. We never move money or share your credentials." |
| PLAID-02 | 03-01, 03-03 | User can see all connected account balances grouped by institution and account type | SATISFIED | AccountsList.tsx renders per-institution cards with balance fields; getAccountsGroupedByInstitution returns grouped data |
| PLAID-03 | 03-02, 03-03 | User can view and search categorized transaction history across all connected accounts | SATISFIED | TransactionList.tsx with search/filter; /api/plaid/transactions GET route; transactions/page.tsx |
| PLAID-04 | 03-02 | System handles Plaid webhook events for transaction updates and item health changes | SATISFIED | verifyPlaidWebhook + dispatchWebhook handle TRANSACTIONS/SYNC_UPDATES_AVAILABLE, ITEM/ERROR, PENDING_EXPIRATION, LOGIN_REPAIRED |
| PLAID-05 | 03-03 | User can disconnect any linked account and delete associated data | SATISFIED | disconnectItem calls itemRemove then DB delete with CASCADE; disconnect route wired; AccountsList disconnect button calls route |
| PLAID-06 | 03-03 | System handles Plaid re-authentication gracefully when banks force token refresh | SATISFIED | getItemsNeedingReauth + ReauthBanner + createUpdateLinkToken + plaid-reauth route; PlaidLinkButton supports update mode |

All 6 PLAID requirements covered. No orphaned requirements detected.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `plaid-sync.ts` | 95-104 | `set: { amount: undefined as any, ... }` in onConflictDoUpdate | BLOCKER | Modified transactions from Plaid are silently not updated. Only new transactions are inserted correctly. Incremental sync correctness is broken for the "modified" list. |
| `plaid-sync.ts` | 95 | Comment "placeholder -- drizzle uses the values from the insert" | WARNING | This comment is incorrect — Drizzle does NOT automatically use insert values when set values are undefined. Misleads future maintainers. |
| `plaid-score.ts` | 99-116 | db.insert without onConflictDoUpdate for checkupResults | INFO | Each call creates a new row rather than upserting. Not a crash but accumulates duplicate score rows. Per schema design, checkupResults has no unique constraint, so this may be intentional history tracking. |

### Human Verification Required

#### 1. Plaid Link Bank Connection (Sandbox)

**Test:** Run `cd finally && npm run dev`, navigate to /dashboard/accounts, click "Connect Bank Account", use Plaid Sandbox credentials (username: `user_good`, password: `pass_good`).
**Expected:** Plaid Link modal opens; after authentication, accounts appear grouped by institution with balances.
**Why human:** Requires live Plaid Sandbox credentials (PLAID_CLIENT_ID, PLAID_SECRET in .env.local) and browser interaction.

#### 2. Transaction Search and Filtering

**Test:** Navigate to /dashboard/transactions, type in the search box, select a category, set date range.
**Expected:** Transaction list updates after 300ms debounce on search; category filter and date range work correctly.
**Why human:** Client-side debounce behavior and UI interaction cannot be verified statically.

#### 3. Disconnect Institution

**Test:** On /dashboard/accounts, click "Disconnect" on a connected institution and confirm the dialog.
**Expected:** Institution card and all associated transactions disappear from both pages.
**Why human:** Requires browser interaction and live Plaid data.

#### 4. Re-authentication Banner

**Test:** Set a plaid_item's status to 'login_required' in the DB directly, then navigate to /dashboard/accounts.
**Expected:** Amber warning banner appears for that institution; clicking "Re-authenticate" opens Plaid Link in update mode (no institution selection step).
**Why human:** Requires triggering login_required state and observing update mode behavior in browser.

### Gaps Summary

One functional gap was found:

**plaid-sync.ts onConflictDoUpdate bug:** The transaction upsert at lines 89-106 calls `.onConflictDoUpdate({ target: plaidTransactionId, set: { amount: undefined as any, ... } })`. In Drizzle ORM, `undefined` values in the `set` clause are skipped, producing an effectively empty SET clause (or a no-op conflict resolution). The result is that when Plaid returns transactions in the `modified` list (e.g., a pending transaction that clears), the existing database row is NOT updated. Only new (`added`) transactions are correctly inserted. To fix, replace the `undefined as any` values with `sql\`excluded.field\`` references.

This gap affects PLAID-03 and PLAID-04 correctness. All other phase infrastructure is fully implemented and wired.

---

_Verified: 2026-03-16T01:35:00Z_
_Verifier: Claude (gsd-verifier)_
