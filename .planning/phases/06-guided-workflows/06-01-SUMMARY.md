---
phase: 06-guided-workflows
plan: 01
subsystem: ui, api, database
tags: [workflows, wizard, drizzle, next.js, jsonb, stepper]

# Dependency graph
requires:
  - phase: 03-connected-accounts
    provides: Plaid schemas for pre-fill helpers
  - phase: 04-intelligence
    provides: detectedIssues schema for dispute pre-fill
  - phase: 05-advocacy
    provides: Complaints schema pattern and API route patterns
provides:
  - WorkflowType, WorkflowStatus, StepDefinition, WorkflowDefinition, WorkflowInstance types
  - workflows DB table with jsonb stepData
  - 3 workflow definitions (dispute, credit_card, mortgage) with 4 steps each
  - Generic WorkflowWizard with stepper, auto-save, read-only mode
  - CRUD API routes for workflow instances
  - Pre-fill helpers for dispute/credit_card/mortgage
  - Shared ComparisonTable, MiniReportCard, AdvocacyDisclosure components
  - Wave 0 test stubs for all 5 workflow requirements
affects: [06-guided-workflows]

# Tech tracking
tech-stack:
  added: []
  patterns: [wizard-stepper, jsonb-merge-patch, auto-save-on-navigate]

key-files:
  created:
    - finally/src/features/workflows/lib/types.ts
    - finally/src/features/workflows/lib/workflow-definitions.ts
    - finally/src/features/workflows/lib/workflow-queries.ts
    - finally/src/features/workflows/lib/workflow-helpers.ts
    - finally/src/features/workflows/components/WorkflowWizard.tsx
    - finally/src/features/workflows/components/WorkflowStepper.tsx
    - finally/src/features/workflows/components/WorkflowCard.tsx
    - finally/src/features/workflows/components/WorkflowSummary.tsx
    - finally/src/features/workflows/components/StepTip.tsx
    - finally/src/shared/db/schema/workflows.ts
    - finally/src/app/api/workflows/route.ts
    - finally/src/app/api/workflows/[id]/route.ts
    - finally/src/shared/components/ComparisonTable.tsx
    - finally/src/shared/components/MiniReportCard.tsx
    - finally/src/shared/components/AdvocacyDisclosure.tsx
    - finally/tests/workflows/dispute-workflow.test.ts
    - finally/tests/workflows/credit-card-workflow.test.ts
    - finally/tests/workflows/mortgage-workflow.test.ts
    - finally/tests/workflows/workflow-helpers.test.ts
    - finally/tests/workflows/workflow-queries.test.ts
  modified:
    - finally/src/shared/db/index.ts
    - finally/src/features/recommendations/components/RecommendationsPage.tsx

key-decisions:
  - "Inlined getCompletedSteps in WorkflowWizard to avoid pulling server-side DB imports into client bundle"
  - "jsonb merge via SQL || operator for stepData updates to preserve existing step data"

patterns-established:
  - "Wizard stepper pattern: WorkflowStepper + WorkflowWizard with auto-save on Next"
  - "jsonb merge-patch for partial step data updates via SQL || operator"
  - "Shared presentational components in src/shared/components/ for cross-feature reuse"

requirements-completed: [WORKFLOW-04, WORKFLOW-05]

# Metrics
duration: 6min
completed: 2026-03-29
---

# Phase 06 Plan 01: Workflow Infrastructure Summary

**Workflow DB schema with jsonb stepData, generic wizard framework with auto-save stepper, 3 workflow definitions (dispute/credit_card/mortgage), CRUD API routes, and pre-fill helpers querying Plaid/detection data**

## Performance

- **Duration:** 6 min
- **Started:** 2026-03-30T02:24:30Z
- **Completed:** 2026-03-30T02:30:59Z
- **Tasks:** 4
- **Files modified:** 22

## Accomplishments
- Workflow DB table with jsonb stepData column and 3 indexes for efficient querying
- Generic WorkflowWizard component with numbered stepper, auto-save on Next via PATCH, beforeunload warning, and read-only mode for completed workflows
- 3 complete workflow definitions (dispute, credit_card, mortgage) each with 4 steps, contextual tips, and CFPB article links
- CRUD API routes (GET/POST /api/workflows, GET/PATCH /api/workflows/[id]) following existing auth patterns
- Pre-fill helpers that query Plaid accounts/transactions and detected issues from shared schemas
- ComparisonTable, MiniReportCard, AdvocacyDisclosure relocated to shared for cross-feature use
- 26 Wave 0 test stubs across 5 files covering all workflow requirements

## Task Commits

Each task was committed atomically:

1. **Task 0: Create Wave 0 test stubs** - `7136f64` (test)
2. **Task 1: DB schema, types, definitions, queries, API routes** - `9372d1a` (feat)
3. **Task 2a: Shared component relocation** - `c206936` (refactor)
4. **Task 2b: Wizard framework components** - `26d920f` (feat)

## Files Created/Modified
- `finally/src/features/workflows/lib/types.ts` - WorkflowType, WorkflowStatus, StepDefinition, WorkflowDefinition, WorkflowInstance, StepComponentProps types
- `finally/src/features/workflows/lib/workflow-definitions.ts` - WORKFLOW_DEFINITIONS, getWorkflowDefinition, WORKFLOW_LIST
- `finally/src/features/workflows/lib/workflow-queries.ts` - createWorkflow, getWorkflow, getUserWorkflows, updateWorkflowStep, completeWorkflow
- `finally/src/features/workflows/lib/workflow-helpers.ts` - getDisputePreFillData, getCreditCardPreFillData, getMortgagePreFillData, getCompletedSteps
- `finally/src/features/workflows/components/WorkflowWizard.tsx` - Generic wizard shell with stepper, nav, auto-save
- `finally/src/features/workflows/components/WorkflowStepper.tsx` - Numbered step bar with checkmarks and responsive mobile view
- `finally/src/features/workflows/components/WorkflowCard.tsx` - Workflow status card with Start/Continue/View actions
- `finally/src/features/workflows/components/WorkflowSummary.tsx` - Completion view with workflow-specific next steps
- `finally/src/features/workflows/components/StepTip.tsx` - Contextual tip with CFPB article link and Ask Help button
- `finally/src/shared/db/schema/workflows.ts` - workflows pgTable with jsonb stepData and indexes
- `finally/src/shared/db/index.ts` - Added workflowsSchema to Drizzle schema
- `finally/src/app/api/workflows/route.ts` - GET (list) and POST (create) workflow endpoints
- `finally/src/app/api/workflows/[id]/route.ts` - GET (single) and PATCH (update/complete) workflow endpoints
- `finally/src/shared/components/ComparisonTable.tsx` - Relocated from recommendations
- `finally/src/shared/components/MiniReportCard.tsx` - Relocated from recommendations
- `finally/src/shared/components/AdvocacyDisclosure.tsx` - Relocated from recommendations
- `finally/tests/workflows/*.test.ts` - 5 test stub files with 26 it.todo entries

## Decisions Made
- Inlined getCompletedSteps utility in WorkflowWizard to avoid importing workflow-helpers.ts (which has DB dependencies) into the client bundle
- Used SQL jsonb || operator for merge-patching stepData to preserve existing step data when updating a single step
- drizzle-kit push skipped (no DATABASE_URL in local env) -- migration file generated for deployment

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Separated client-side getCompletedSteps from server-side helpers**
- **Found during:** Task 2b (WorkflowWizard implementation)
- **Issue:** WorkflowWizard (client component) imported getCompletedSteps from workflow-helpers.ts which also exports server-side DB queries, causing potential bundling issues
- **Fix:** Inlined the pure getCompletedSteps function directly in WorkflowWizard.tsx
- **Files modified:** finally/src/features/workflows/components/WorkflowWizard.tsx
- **Verification:** tsc --noEmit passes, no new errors
- **Committed in:** 26d920f (Task 2b commit)

---

**Total deviations:** 1 auto-fixed (1 bug)
**Impact on plan:** Minor fix to avoid client/server bundling issue. No scope creep.

## Issues Encountered
- drizzle-kit push requires DATABASE_URL which is not available in the local execution environment. Migration SQL file was generated successfully and will apply when deployed or when env vars are available.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Workflow infrastructure complete: types, DB, definitions, queries, API routes, wizard framework
- Plan 02 can import WorkflowWizard and stepComponents to build individual step UIs
- Plan 03 can wire ContextualHelp into the isHelpOpen state already tracked in WorkflowWizard
- Shared components available for cross-feature use

---
*Phase: 06-guided-workflows*
*Completed: 2026-03-29*
