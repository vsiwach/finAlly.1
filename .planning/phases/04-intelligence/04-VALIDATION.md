---
phase: 4
slug: intelligence
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-16
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 4.x |
| **Config file** | finally/vitest.config.ts |
| **Quick run command** | `cd finally && npx vitest run --reporter=verbose` |
| **Full suite command** | `cd finally && npx vitest run --reporter=verbose` |
| **Estimated runtime** | ~20 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd finally && npx vitest run --reporter=verbose`
- **After every plan wave:** Run `cd finally && npx vitest run --reporter=verbose`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 20 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 04-01-01 | 01 | 1 | DETECT-01, DETECT-02, DETECT-03, DETECT-04 | unit | `cd finally && npx vitest run tests/detection/ -x` | ❌ W0 | ⬜ pending |
| 04-01-02 | 01 | 1 | DETECT-05 | unit | `cd finally && npx vitest run tests/detection/detection-queries.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-02-01 | 02 | 1 | COMPANY-01, COMPANY-02, COMPANY-03 | unit | `cd finally && npx vitest run tests/company-intel/ -x` | ❌ W0 | ⬜ pending |
| 04-02-02 | 02 | 1 | COMPANY-04 | unit | `cd finally && npx vitest run tests/company-intel/institution-scorer.test.ts -x` | ❌ W0 | ⬜ pending |
| 04-03-01 | 03 | 2 | DETECT-06 | unit | `cd finally && npx vitest run tests/detection/issues-dashboard.test.tsx -x` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/detection/fee-detector.test.ts` — stubs for DETECT-01
- [ ] `tests/detection/rate-detector.test.ts` — stubs for DETECT-02
- [ ] `tests/detection/suspicious-detector.test.ts` — stubs for DETECT-03
- [ ] `tests/detection/compliance-detector.test.ts` — stubs for DETECT-04
- [ ] `tests/detection/detection-queries.test.ts` — stubs for DETECT-05
- [ ] `tests/company-intel/report-card.test.ts` — stubs for COMPANY-01, COMPANY-02
- [ ] `tests/company-intel/industry-averages.test.ts` — stubs for COMPANY-03
- [ ] `tests/company-intel/institution-scorer.test.ts` — stubs for COMPANY-04

All tests mock CFPB API calls and use fixture transaction data. No real API calls in unit tests.

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Issues dashboard shows prioritized alerts | DETECT-06 | Visual layout verification | 1. Connect sandbox account 2. Trigger fee detection 3. Verify alerts appear sorted by severity |
| Company report card renders all metrics | COMPANY-01 | Visual layout + CFPB API integration | 1. Search for "Chase" 2. Verify complaint volume, resolution %, response % displayed |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 20s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
