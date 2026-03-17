---
phase: 6
slug: guided-workflows
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-17
---

# Phase 6 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (jsdom environment) |
| **Config file** | `finally/vitest.config.ts` |
| **Quick run command** | `cd finally && npx vitest run tests/workflows/ --reporter=verbose` |
| **Full suite command** | `cd finally && npx vitest run` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `cd finally && npx vitest run tests/workflows/ --reporter=verbose`
- **After every plan wave:** Run `cd finally && npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 06-01-01 | 01 | 1 | WORKFLOW-01 | unit | `cd finally && npx vitest run tests/workflows/dispute-workflow.test.ts -x` | ❌ W0 | ⬜ pending |
| 06-01-02 | 01 | 1 | WORKFLOW-02 | unit | `cd finally && npx vitest run tests/workflows/credit-card-workflow.test.ts -x` | ❌ W0 | ⬜ pending |
| 06-01-03 | 01 | 1 | WORKFLOW-03 | unit | `cd finally && npx vitest run tests/workflows/mortgage-workflow.test.ts -x` | ❌ W0 | ⬜ pending |
| 06-02-01 | 02 | 1 | WORKFLOW-04 | unit | `cd finally && npx vitest run tests/workflows/workflow-helpers.test.ts -x` | ❌ W0 | ⬜ pending |
| 06-03-01 | 03 | 1 | WORKFLOW-05 | unit | `cd finally && npx vitest run tests/workflows/workflow-queries.test.ts -x` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/workflows/` directory — new test directory needed
- [ ] `tests/workflows/dispute-workflow.test.ts` — stubs for WORKFLOW-01
- [ ] `tests/workflows/credit-card-workflow.test.ts` — stubs for WORKFLOW-02
- [ ] `tests/workflows/mortgage-workflow.test.ts` — stubs for WORKFLOW-03
- [ ] `tests/workflows/workflow-helpers.test.ts` — stubs for WORKFLOW-04
- [ ] `tests/workflows/workflow-queries.test.ts` — stubs for WORKFLOW-05

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Visual step progress indicator | WORKFLOW-05 | UI rendering verification | Navigate through workflow, confirm step indicators update correctly |
| Contextual chat panel interaction | WORKFLOW-01/02/03 | Complex UI interaction | Open workflow step, verify chat Sheet opens with correct context |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
