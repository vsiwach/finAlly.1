---
phase: 3
slug: connected-accounts
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-16
---

# Phase 3 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 4.x |
| **Config file** | finally/vitest.config.ts |
| **Quick run command** | `cd finally && npx vitest run --reporter=verbose` |
| **Full suite command** | `cd finally && npx vitest run --reporter=verbose` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd finally && npx vitest run --reporter=verbose`
- **After every plan wave:** Run `cd finally && npx vitest run --reporter=verbose`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 03-01-01 | 01 | 1 | PLAID-01 | unit | `cd finally && npx vitest run tests/features/accounts/plaid-link.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-01-02 | 01 | 1 | PLAID-02 | unit | `cd finally && npx vitest run tests/features/accounts/accounts-list.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-02-01 | 02 | 2 | PLAID-03 | unit | `cd finally && npx vitest run tests/features/accounts/plaid-sync.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-02-02 | 02 | 2 | PLAID-04 | unit | `cd finally && npx vitest run tests/features/accounts/plaid-webhooks.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-03-01 | 03 | 2 | PLAID-05 | unit | `cd finally && npx vitest run tests/features/accounts/disconnect.test.ts -x` | ❌ W0 | ⬜ pending |
| 03-03-02 | 03 | 2 | PLAID-06 | unit | `cd finally && npx vitest run tests/features/accounts/reauth.test.ts -x` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/features/accounts/plaid-link.test.ts` — stubs for PLAID-01 (mock PlaidApi, test token exchange)
- [ ] `tests/features/accounts/accounts-list.test.ts` — stubs for PLAID-02 (grouping logic)
- [ ] `tests/features/accounts/plaid-sync.test.ts` — stubs for PLAID-03 (cursor management, upsert/delete)
- [ ] `tests/features/accounts/plaid-webhooks.test.ts` — stubs for PLAID-04 (JWT verification, dispatch)
- [ ] `tests/features/accounts/disconnect.test.ts` — stubs for PLAID-05 (item removal)
- [ ] `tests/features/accounts/reauth.test.ts` — stubs for PLAID-06 (status detection, update mode token)

All tests should mock PlaidApi calls (never hit real Plaid API in unit tests). Use vitest `vi.mock()` for the plaid client module.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Plaid Link modal opens and connects sandbox account | PLAID-01 | Requires browser interaction with Plaid iframe | 1. Navigate to /accounts 2. Click "Connect Bank" 3. Use sandbox credentials (user_good/pass_good) 4. Verify account appears |
| Re-auth flow triggers Link update mode | PLAID-06 | Requires simulated ITEM_LOGIN_REQUIRED state | 1. Use Plaid sandbox to trigger re-auth 2. Verify banner appears 3. Click re-authenticate 4. Verify LOGIN_REPAIRED |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
