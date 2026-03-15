---
phase: 1
slug: foundation
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-03-15
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest |
| **Config file** | none — Wave 0 installs |
| **Quick run command** | `npx vitest run --reporter=verbose` |
| **Full suite command** | `npx vitest run` |
| **Estimated runtime** | ~15 seconds |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run --reporter=verbose`
- **After every plan wave:** Run `npx vitest run`
- **Before `/gsd:verify-work`:** Full suite must be green
- **Max feedback latency:** 15 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 01-01-01 | 01 | 1 | AUTH-01 | integration | `npx vitest run src/__tests__/auth` | ❌ W0 | ⬜ pending |
| 01-01-02 | 01 | 1 | AUTH-02 | unit | `npx vitest run src/__tests__/auth` | ❌ W0 | ⬜ pending |
| 01-01-03 | 01 | 1 | AUTH-03 | unit | `npx vitest run src/__tests__/encryption` | ❌ W0 | ⬜ pending |
| 01-01-04 | 01 | 1 | AUTH-04 | config | `npx vitest run src/__tests__/security` | ❌ W0 | ⬜ pending |
| 01-01-05 | 01 | 1 | AUTH-05 | unit | `npx vitest run src/__tests__/encryption` | ❌ W0 | ⬜ pending |
| 01-02-01 | 02 | 1 | DATA-01 | integration | `npx vitest run src/__tests__/data-pipeline` | ❌ W0 | ⬜ pending |
| 01-02-02 | 02 | 1 | DATA-02 | integration | `npx vitest run src/__tests__/data-pipeline` | ❌ W0 | ⬜ pending |
| 01-02-03 | 02 | 1 | DATA-03 | integration | `npx vitest run src/__tests__/data-pipeline` | ❌ W0 | ⬜ pending |
| 01-02-04 | 02 | 1 | DATA-04 | integration | `npx vitest run src/__tests__/data-pipeline` | ❌ W0 | ⬜ pending |
| 01-02-05 | 02 | 1 | DATA-05 | integration | `npx vitest run src/__tests__/data-pipeline` | ❌ W0 | ⬜ pending |
| 01-02-06 | 02 | 1 | DATA-06 | integration | `npx vitest run src/__tests__/data-pipeline` | ❌ W0 | ⬜ pending |
| 01-03-01 | 03 | 2 | DESIGN-01 | snapshot | `npx vitest run src/__tests__/components` | ❌ W0 | ⬜ pending |
| 01-03-02 | 03 | 2 | DESIGN-02 | snapshot | `npx vitest run src/__tests__/components` | ❌ W0 | ⬜ pending |
| 01-03-03 | 03 | 2 | DESIGN-03 | e2e | manual | N/A | ⬜ pending |
| 01-03-04 | 03 | 2 | DESIGN-04 | unit | `npx vitest run src/__tests__/utils` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `vitest` + `@testing-library/react` — install test framework
- [ ] `vitest.config.ts` — configure with jsdom environment
- [ ] `src/__tests__/auth/` — test stubs for AUTH-01..05
- [ ] `src/__tests__/data-pipeline/` — test stubs for DATA-01..06
- [ ] `src/__tests__/components/` — test stubs for DESIGN-01..02
- [ ] `src/__tests__/utils/` — test stubs for DESIGN-04 (financial formatting)
- [ ] `src/__tests__/encryption/` — test stubs for AUTH-03, AUTH-05

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Mobile-responsive design | DESIGN-03 | Visual layout requires browser testing | Open in Chrome DevTools mobile view, verify all pages render correctly at 375px, 768px, 1024px |
| OAuth flow with Google/Apple | AUTH-01 | Requires real OAuth provider interaction | Sign up with Google, verify redirect, verify session created |
| Dark mode toggle | DESIGN-01 | Visual theme verification | Toggle dark mode, verify all components render correctly in both themes |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 15s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
