---
phase: 02
slug: financial-checkup
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-15
---

# Phase 02 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 4.1.0 |
| **Config file** | `finally/vitest.config.ts` |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~10 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 02-01-01 | 01 | 1 | SCORE-01 | unit | `npx vitest run tests/features/checkup/questions.test.ts -t "questions"` | ❌ W0 | ⬜ pending |
| 02-01-02 | 01 | 1 | SCORE-02 | unit | `npx vitest run tests/features/checkup/scoring.test.ts -t "IRT"` | ❌ W0 | ⬜ pending |
| 02-01-03 | 01 | 1 | SCORE-02 | unit | `npx vitest run tests/features/checkup/scoring.test.ts -t "reverse"` | ❌ W0 | ⬜ pending |
| 02-01-04 | 01 | 1 | SCORE-03 | unit | `npx vitest run tests/features/checkup/benchmarks.test.ts` | ❌ W0 | ⬜ pending |
| 02-01-05 | 01 | 1 | SCORE-05 | unit | `npx vitest run tests/features/checkup/insights.test.ts` | ❌ W0 | ⬜ pending |
| 02-02-01 | 02 | 2 | AGENT-01 | integration | `npx vitest run tests/features/chat/api.test.ts` | ❌ W0 | ⬜ pending |
| 02-02-02 | 02 | 2 | AGENT-02 | unit | `npx vitest run tests/features/chat/tools.test.ts -t "sources"` | ❌ W0 | ⬜ pending |
| 02-02-03 | 02 | 2 | AGENT-03 | unit | `npx vitest run tests/features/chat/tools.test.ts -t "execute"` | ❌ W0 | ⬜ pending |
| 02-02-04 | 02 | 2 | AGENT-04 | unit | `npx vitest run tests/features/chat/system-prompt.test.ts` | ❌ W0 | ⬜ pending |
| 02-02-05 | 02 | 2 | AGENT-05 | unit | `npx vitest run tests/features/chat/system-prompt.test.ts -t "personalize"` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `tests/features/checkup/questions.test.ts` — validates question config, response options, reverse coding flags
- [ ] `tests/features/checkup/scoring.test.ts` — validates IRT lookup, edge cases (score 0, score 40), reverse coding
- [ ] `tests/features/checkup/benchmarks.test.ts` — validates benchmark query by demographic
- [ ] `tests/features/checkup/insights.test.ts` — validates insight generation from weak areas
- [ ] `tests/features/chat/tools.test.ts` — validates RAG search returns sources, complaint lookup returns data
- [ ] `tests/features/chat/system-prompt.test.ts` — validates advocacy tone, personalization
- [ ] `tests/features/chat/api.test.ts` — integration test for /api/chat route (mocked LLM)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Chat streaming renders progressively | AGENT-01 | Visual streaming behavior | Open chat, send question, verify tokens appear incrementally |
| Advocacy vs advice tone | AGENT-04 | Subjective language assessment | Ask for specific financial advice, verify response stays in advocacy lane |
| Assessment UX flow | SCORE-01 | Multi-step UI interaction | Complete all 10 questions, verify progress and transitions |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 10s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
