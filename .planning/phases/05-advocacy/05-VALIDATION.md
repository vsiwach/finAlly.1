---
phase: 5
slug: advocacy
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-16
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest |
| **Config file** | `finally/vitest.config.ts` |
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
| 05-01-01 | 01 | 1 | COMPLAINT-01, COMPLAINT-02 | unit | `cd finally && npx vitest run src/features/complaints` | ❌ W0 | ⬜ pending |
| 05-01-02 | 01 | 1 | COMPLAINT-03 | unit | `cd finally && npx vitest run src/features/complaints` | ❌ W0 | ⬜ pending |
| 05-01-03 | 01 | 1 | COMPLAINT-04 | unit | `cd finally && npx vitest run src/features/complaints` | ❌ W0 | ⬜ pending |
| 05-02-01 | 02 | 1 | COMPLAINT-05, COMPLAINT-06 | unit | `cd finally && npx vitest run src/features/complaints` | ❌ W0 | ⬜ pending |
| 05-03-01 | 03 | 2 | RECS-01, RECS-02 | unit | `cd finally && npx vitest run src/features/recommendations` | ❌ W0 | ⬜ pending |
| 05-03-02 | 03 | 2 | RECS-03, RECS-04 | unit | `cd finally && npx vitest run src/features/recommendations` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `src/features/complaints/__tests__/` — test stubs for complaint drafting, tracking, escalation
- [ ] `src/features/recommendations/__tests__/` — test stubs for ranking, personalization, disclosure

*Existing vitest infrastructure covers framework needs.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Side-by-side complaint editor UX | COMPLAINT-03 | Visual layout verification | Open complaint draft, verify evidence panel left / narrative editor right |
| CFPB portal step-by-step guidance | COMPLAINT-04 | External portal interaction | Follow guided steps to CFPB portal, verify each step has correct pre-filled data |
| Advocacy disclosure visibility | RECS-04 | Visual/content verification | Navigate to /recommendations, verify disclosure banner is visible and unambiguous |
| Comparison table readability | RECS-01 | Visual layout | View comparison table with 3 products, verify columns align and data is clear |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
