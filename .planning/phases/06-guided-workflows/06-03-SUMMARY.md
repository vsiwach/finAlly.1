---
phase: 06-guided-workflows
plan: 03
subsystem: ui, api
tags: [ai-sdk-v6, contextual-help, deep-links, workflow-suggestions, shadcn-sheet]

requires:
  - phase: 06-guided-workflows/01
    provides: WorkflowWizard with isHelpOpen state stub, workflow types and definitions
  - phase: 06-guided-workflows/02
    provides: Step components, StepTip with onAskHelp callback
  - phase: 04-intelligence
    provides: Detection IssueCard component for deep link integration

provides:
  - ContextualHelp sheet component with step-aware AI chat
  - suggestWorkflow tool in chat API for AI-driven workflow discovery
  - Deep links from detected issues to dispute workflow
  - Complete end-to-end workflow integration across features

affects: []

tech-stack:
  added: []
  patterns:
    - DefaultChatTransport with body for passing extra context to chat API
    - Sheet-based contextual help panel pattern for in-context assistance

key-files:
  created:
    - finally/src/features/workflows/components/ContextualHelp.tsx
  modified:
    - finally/src/features/workflows/components/WorkflowWizard.tsx
    - finally/src/app/api/chat/route.ts
    - finally/src/features/chat/lib/system-prompt.ts
    - finally/src/features/detection/components/IssueCard.tsx

key-decisions:
  - "DefaultChatTransport with body for workflow context passing instead of custom endpoint"
  - "Parts-based message rendering in ContextualHelp for AI SDK v6 UIMessage compatibility"
  - "Link element styled as outline button for dispute deep link (Button asChild not supported in base-ui variant)"

patterns-established:
  - "Transport body pattern: pass extra context to shared chat API via DefaultChatTransport body"
  - "Disputable issue filter: only excessive_fee and suspicious_pattern types show dispute action"

requirements-completed: [WORKFLOW-04, WORKFLOW-05]

duration: 6min
completed: 2026-03-30
---

# Phase 6 Plan 3: Cross-Feature Integration Summary

**Contextual help chat panel, AI workflow suggestions via suggestWorkflow tool, and deep links from detection issues to dispute workflow**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-30T02:43:59Z
- **Completed:** 2026-03-30T02:50:00Z
- **Tasks:** 2 (1 auto + 1 checkpoint auto-approved)
- **Files modified:** 5

## Accomplishments
- ContextualHelp sheet component with step-aware AI chat using DefaultChatTransport to pass workflow context
- WorkflowWizard fully wired: StepTip onAskHelp -> isHelpOpen -> ContextualHelp sheet opens with current step context
- suggestWorkflow tool added to chat API enabling AI to suggest guided workflows during conversation
- System prompt updated with workflow context injection and workflow suggestion instructions
- Deep link from IssueCard to dispute workflow for disputable issue types (excessive_fee, suspicious_pattern)

## Task Commits

Each task was committed atomically:

1. **Task 1: Contextual help panel, WorkflowWizard wiring, deep link, and AI suggest-workflow tool** - `4699a5b` (feat)
2. **Task 2: Visual verification** - auto-approved checkpoint

**Plan metadata:** (pending)

## Files Created/Modified
- `finally/src/features/workflows/components/ContextualHelp.tsx` - Sheet-based contextual help chat panel with step-aware AI
- `finally/src/features/workflows/components/WorkflowWizard.tsx` - Wired ContextualHelp import and rendering
- `finally/src/app/api/chat/route.ts` - Added workflowContext body param and suggestWorkflow tool
- `finally/src/features/chat/lib/system-prompt.ts` - Added WorkflowContext param and workflow suggestion instructions
- `finally/src/features/detection/components/IssueCard.tsx` - Added dispute deep link for disputable issue types

## Decisions Made
- Used DefaultChatTransport with body to pass workflowContext to the shared /api/chat endpoint, matching existing chat-page pattern
- Used parts-based message rendering (not msg.content) for AI SDK v6 UIMessage compatibility
- Used styled Link element instead of Button asChild for dispute deep link since base-ui Button variant does not support asChild

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixed AI SDK v6 useChat API incompatibility**
- **Found during:** Task 1 (ContextualHelp creation)
- **Issue:** Plan specified `api` and `body` options on useChat, but v6 requires `transport` with DefaultChatTransport
- **Fix:** Used DefaultChatTransport with api/body options wrapped in useMemo, matching existing chat-page pattern
- **Files modified:** finally/src/features/workflows/components/ContextualHelp.tsx
- **Verification:** TypeScript compilation passes
- **Committed in:** 4699a5b

**2. [Rule 3 - Blocking] Fixed Button asChild not supported**
- **Found during:** Task 1 (IssueCard deep link)
- **Issue:** base-ui Button variant does not expose asChild prop
- **Fix:** Used Link element directly with button-matching Tailwind classes
- **Files modified:** finally/src/features/detection/components/IssueCard.tsx
- **Verification:** TypeScript compilation passes
- **Committed in:** 4699a5b

---

**Total deviations:** 2 auto-fixed (2 blocking)
**Impact on plan:** Both auto-fixes necessary for compilation. No scope creep.

## Issues Encountered
None beyond the auto-fixed blocking issues above.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Phase 6 (Guided Workflows) is now complete with all 3 plans delivered
- Full workflow system: wizard framework, step components, contextual help, AI suggestions, deep links
- All 6 phases of v1.0 are complete

---
*Phase: 06-guided-workflows*
*Completed: 2026-03-30*
