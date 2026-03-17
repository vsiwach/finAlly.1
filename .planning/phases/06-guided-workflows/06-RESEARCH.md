# Phase 6: Guided Workflows - Research

**Researched:** 2026-03-17
**Domain:** Multi-step wizard workflows with data personalization, auto-save, and cross-feature integration
**Confidence:** HIGH

## Summary

Phase 6 builds three guided financial workflows (Disputing Charges, Choosing a Credit Card, Buying a House) on top of a shared wizard framework. The primary technical challenge is creating a reusable multi-step wizard component that auto-saves per step, pre-fills from Plaid data, and integrates deeply with existing features (detection, complaints, recommendations, chat).

The codebase already has all the data sources needed: `plaidAccounts`/`plaidTransactions` tables for financial data, `detectedIssues` for dispute pre-filling, `creditCardAgreements` and `companyStats` for credit card comparison, `hmdaData` for mortgage context, and `askCfpbArticles` for contextual tips. The chat agent already supports tool calling via AI SDK v6. The main work is building the wizard framework, defining step content per workflow, creating the workflow persistence schema, and wiring deep links and the AI suggest-workflow tool.

**Primary recommendation:** Build a generic `WorkflowWizard` component that takes a workflow definition (steps array with validation, data requirements, and render functions), handles navigation/progress/auto-save, and is instantiated three times with different step configs. Use a single `workflows` table with jsonb `stepData` for state persistence.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- Multi-step wizard with one focused step per screen, numbered stepper bar at top
- Completed steps get checkmark, current step highlighted
- All three workflows share the same wizard component framework
- Linear step progression with ability to skip optional steps
- Back/Next navigation between steps
- Auto-save per step (each completed step saved to DB automatically)
- When user returns, land on last incomplete step
- No manual save button
- Auto-populated fields from Plaid data with user confirmation before proceeding
- Manual entry fallback for users without Plaid
- HMDA mortgage data shown as local market context benchmarks
- Dispute workflow final step hands off to Phase 5 complaint system (pre-fills complaint draft)
- Credit card workflow final step reuses Phase 5 ComparisonTable component filtered to credit cards
- Contextual tips per step (1-2 sentences + expandable "Learn more" to CFPB article)
- Embedded "Ask about this" help button per step opening contextual chat panel (slide-over)
- Dedicated /workflows page in main nav with workflow cards showing status
- Contextual deep links from other features
- AI chat agent gets suggest-workflow tool
- Workflows require login
- Multiple instances of same workflow allowed
- Summary + next actions screen on completion
- Completed workflows accessible as read-only on /workflows page

### Claude's Discretion
- Exact step definitions for each workflow (number of steps, step names, step content)
- Wizard component implementation details (animation, transitions)
- Contextual chat panel implementation (sheet, modal, or slide-over)
- Database schema for workflow state persistence
- How deep links pass context to pre-fill workflow fields
- Mobile responsive layout adjustments for stepper and wizard

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| WORKFLOW-01 | "Disputing Charges" workflow with Plaid evidence and dispute guidance | Shared wizard framework + dispute step definitions + detection issue integration + complaint handoff |
| WORKFLOW-02 | "Choosing a Credit Card" workflow comparing cards using CFPB data | Shared wizard framework + credit card step definitions + creditCardAgreements table + ComparisonTable reuse |
| WORKFLOW-03 | "Buying a House" workflow using HMDA data and financial profile | Shared wizard framework + mortgage step definitions + hmdaData table + Plaid profile aggregation |
| WORKFLOW-04 | Each workflow pulls Plaid data and CFPB datasets to personalize | Auto-populate pattern from Plaid queries + CFPB data queries + manual fallback UI |
| WORKFLOW-05 | Progress display and save/resume | Stepper component + workflows DB table with jsonb stepData + auto-save on step completion |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js 14 (App Router) | 14+ | Routing, SSR, API routes | Already in stack |
| Drizzle ORM | existing | Workflow state persistence | Already in stack |
| shadcn/ui | existing | UI components (Sheet, Card, Badge, Button) | Already in stack |
| AI SDK v6 | existing | Contextual chat panel + suggest-workflow tool | Already in stack |
| Tailwind CSS | existing | Styling | Already in stack |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| lucide-react | existing | Icons for stepper (Check, Circle, ChevronRight) | Stepper and navigation icons |
| zod | existing | Workflow step validation schemas | Validate step data before save |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Custom wizard | react-hook-form multi-step | Adds dependency; custom is simpler given fixed step structures |
| jsonb stepData | Separate table per step | More tables, more joins; jsonb is simpler for variable step structures |

**Installation:**
No new packages needed. Everything required is already in the project.

## Architecture Patterns

### Recommended Project Structure
```
src/features/workflows/
  components/
    WorkflowWizard.tsx          # Generic wizard shell (stepper + nav + auto-save)
    WorkflowStepper.tsx         # Numbered stepper bar component
    WorkflowCard.tsx            # Card for /workflows listing page
    WorkflowSummary.tsx         # Completion summary + next actions
    ContextualHelp.tsx          # "Ask about this" slide-over chat panel
    StepTip.tsx                 # Contextual tip with Learn More link
    DisputeSteps/               # Step components for dispute workflow
      SelectCharge.tsx
      GatherEvidence.tsx
      ReviewEvidence.tsx
      FileAction.tsx            # Hands off to complaint system
    CreditCardSteps/            # Step components for credit card workflow
      AssessNeeds.tsx
      SetPreferences.tsx
      CompareCards.tsx           # Reuses ComparisonTable from shared
      ReviewSelection.tsx
    MortgageSteps/              # Step components for mortgage workflow
      AssessReadiness.tsx
      ExploreMarket.tsx         # HMDA data benchmarks
      ReviewProfile.tsx
      NextSteps.tsx
  lib/
    workflow-definitions.ts     # Step configs for all 3 workflows
    workflow-queries.ts         # DB CRUD for workflow instances
    workflow-helpers.ts         # Plaid data fetching, pre-fill logic
    types.ts                    # TypeScript interfaces

src/shared/db/schema/
    workflows.ts                # New schema file for workflows table

src/app/(auth)/dashboard/workflows/
    page.tsx                    # /workflows listing page
    [id]/
      page.tsx                  # Active workflow instance page
```

### Pattern 1: Workflow Definition as Data
**What:** Define each workflow as a typed config object, not hardcoded UI
**When to use:** All three workflows
**Example:**
```typescript
// src/features/workflows/lib/types.ts
export type WorkflowType = 'dispute' | 'credit_card' | 'mortgage';
export type WorkflowStatus = 'in_progress' | 'completed' | 'abandoned';

export interface StepDefinition {
  id: string;
  name: string;           // Display name for stepper
  description: string;    // Short description
  required: boolean;      // Can this step be skipped?
  cfpbArticleUrl?: string; // Link for "Learn more"
  tipText?: string;       // 1-2 sentence contextual tip
}

export interface WorkflowDefinition {
  type: WorkflowType;
  title: string;
  description: string;
  icon: string;           // lucide icon name
  steps: StepDefinition[];
}

export interface WorkflowInstance {
  id: string;
  userId: string;
  type: WorkflowType;
  status: WorkflowStatus;
  currentStepIndex: number;
  stepData: Record<string, unknown>; // jsonb - keyed by step id
  metadata: Record<string, unknown>; // deep link context, source issue id, etc.
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
}
```

### Pattern 2: Auto-Save Per Step
**What:** Save step data to DB whenever user completes a step (clicks Next)
**When to use:** Every step transition
**Example:**
```typescript
// In WorkflowWizard.tsx
async function handleNext(stepData: Record<string, unknown>) {
  // 1. Validate current step
  // 2. Save step data to DB via API
  await fetch(`/api/workflows/${workflowId}`, {
    method: 'PATCH',
    body: JSON.stringify({
      stepData: { [currentStep.id]: stepData },
      currentStepIndex: nextIndex,
    }),
  });
  // 3. Advance to next step
  setCurrentStep(nextIndex);
}
```

### Pattern 3: Shared Feature Access via Shared Layer
**What:** Workflows need data from detection, recommendations, complaints -- access through shared DB queries, never import from other features
**When to use:** All cross-feature data access
**Example:**
```typescript
// CORRECT: Import from shared DB schema
import { detectedIssues } from '@/shared/db/schema/detection';
import { db } from '@/shared/db';

// WRONG: Import from another feature
// import { getIssuesForUser } from '@/features/detection/lib/detection-queries';

// Instead, create workflow-specific queries in workflows/lib/
export async function getDisputeableIssues(userId: string) {
  return db.select().from(detectedIssues)
    .where(and(
      eq(detectedIssues.userId, userId),
      eq(detectedIssues.status, 'new')
    ));
}
```

**IMPORTANT NOTE:** The project rule is "features NEVER import from other features, only from shared." However, the CONTEXT.md explicitly states reusing `ComparisonTable` from Phase 5 recommendations and `ReportCard` component. To honor both constraints, these shared components should either be (a) moved to `src/shared/` or (b) re-exported through a shared path, or (c) treated as an exception since they are presentational components. The planner should decide -- recommend option (a): move `ComparisonTable` to a shared components location before the workflow feature imports it.

### Pattern 4: Deep Link Context via URL Search Params
**What:** Pass pre-fill context when linking from other features to workflows
**When to use:** "Dispute this charge" from issues, "Find the right card" from recommendations
**Example:**
```typescript
// From detection issue card
<Link href={`/dashboard/workflows/new?type=dispute&issueId=${issue.id}`}>
  Dispute this charge
</Link>

// In workflow creation page, read params and pre-fill
const searchParams = useSearchParams();
const issueId = searchParams.get('issueId');
// Fetch issue data server-side and inject into step 1
```

### Anti-Patterns to Avoid
- **Storing workflow state client-side only:** Must persist to DB for resume. Client state is derived from DB state.
- **Building three separate wizard implementations:** All three workflows must share the same `WorkflowWizard` component.
- **Importing between feature modules:** Use shared DB schemas and move shared components to `src/shared/`.
- **Blocking workflow start on Plaid connection:** Manual entry fallback is required. Plaid data is enhancement, not prerequisite.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Stepper progress indicator | Custom SVG stepper | Tailwind-styled div stepper with lucide icons | Simple numbered steps with checkmarks; no complex graphics needed |
| Contextual chat panel | New chat implementation | Extend existing chat with Sheet component + workflow context in system prompt | Reuse the entire AI SDK v6 chat infrastructure |
| Credit card comparison | New ranking display | Existing `ComparisonTable` component from recommendations | Already handles pagination, scoring display, feature comparison |
| Form validation | Custom validation | Zod schemas (already in project) | Consistent with tool inputSchema pattern |

**Key insight:** The three workflows are content-heavy but infrastructure-light. The wizard framework is the one genuinely new component; everything else (chat, comparison, detection data, complaint creation) already exists and should be reused.

## Common Pitfalls

### Pitfall 1: Stale Plaid Data in Pre-filled Fields
**What goes wrong:** User starts workflow, Plaid data updates, pre-filled values become stale
**Why it happens:** Auto-populated fields are snapshots from query time
**How to avoid:** Fetch Plaid data fresh when rendering each step (not at workflow creation). Store user-confirmed values in stepData, not raw Plaid references.
**Warning signs:** User sees different numbers when going back to a previous step

### Pitfall 2: Lost State on Navigation
**What goes wrong:** User navigates away mid-workflow, loses unsaved step data
**Why it happens:** Auto-save only fires on "Next" -- partial step data is lost
**How to avoid:** Auto-save fires on Next (committed data). Warn with browser beforeunload if step has unsaved changes. Keep step forms controlled so partial state is in React state.
**Warning signs:** Users report lost data after browser back button

### Pitfall 3: Feature Import Violations
**What goes wrong:** Workflows import directly from complaints/detection/recommendations features
**Why it happens:** Convenience -- the function already exists in the other feature
**How to avoid:** Create workflow-specific query functions that use shared DB schemas. Move reusable UI components to shared.
**Warning signs:** Import paths like `@/features/complaints/lib/...` in workflow files

### Pitfall 4: Overcomplicating Step Validation
**What goes wrong:** Complex multi-field validation logic duplicated across steps
**Why it happens:** Each step has different fields and rules
**How to avoid:** Define a Zod schema per step in the workflow definition. Validate against it before allowing Next.
**Warning signs:** Validation logic scattered across step components

### Pitfall 5: Complaint Handoff Data Mismatch
**What goes wrong:** Dispute workflow completes but complaint creation fails due to missing fields
**Why it happens:** Complaint table requires companyName, product, evidence -- workflow step data may not map cleanly
**How to avoid:** Define a clear mapping function from dispute workflow stepData to complaint creation params. Test the handoff explicitly.
**Warning signs:** Errors when clicking "File CFPB Complaint" at end of dispute workflow

## Code Examples

### Database Schema for Workflows
```typescript
// src/shared/db/schema/workflows.ts
import { pgTable, text, timestamp, integer, jsonb, index } from 'drizzle-orm/pg-core';
import { users } from './auth';
import crypto from 'crypto';

export const workflows = pgTable('workflows', {
  id: text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').notNull(),              // 'dispute' | 'credit_card' | 'mortgage'
  status: text('status').default('in_progress').notNull(), // 'in_progress' | 'completed' | 'abandoned'
  currentStepIndex: integer('current_step_index').default(0).notNull(),
  stepData: jsonb('step_data').default({}).notNull(),      // { [stepId]: { ...fields } }
  metadata: jsonb('metadata').default({}).notNull(),       // { sourceIssueId?, sourceType?, deepLinkContext? }
  createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
  updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow(),
  completedAt: timestamp('completed_at', { mode: 'date' }),
}, (table) => [
  index('workflows_user_idx').on(table.userId),
  index('workflows_type_idx').on(table.type),
  index('workflows_status_idx').on(table.status),
]);
```

### Stepper Component Pattern
```typescript
// src/features/workflows/components/WorkflowStepper.tsx
import { Check } from 'lucide-react';
import type { StepDefinition } from '../lib/types';

interface StepperProps {
  steps: StepDefinition[];
  currentIndex: number;
  completedSteps: Set<number>;
}

export function WorkflowStepper({ steps, currentIndex, completedSteps }: StepperProps) {
  return (
    <nav className="flex items-center gap-2">
      {steps.map((step, i) => {
        const isCompleted = completedSteps.has(i);
        const isCurrent = i === currentIndex;
        return (
          <div key={step.id} className="flex items-center gap-2">
            {i > 0 && <div className={`h-px w-8 ${isCompleted ? 'bg-brand-600' : 'bg-border'}`} />}
            <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium
              ${isCompleted ? 'bg-brand-600 text-white' : ''}
              ${isCurrent ? 'border-2 border-brand-600 text-brand-600' : ''}
              ${!isCompleted && !isCurrent ? 'border border-border text-muted-foreground' : ''}
            `}>
              {isCompleted ? <Check className="h-4 w-4" /> : i + 1}
            </div>
            <span className={`hidden text-sm sm:inline ${isCurrent ? 'font-medium' : 'text-muted-foreground'}`}>
              {step.name}
            </span>
          </div>
        );
      })}
    </nav>
  );
}
```

### Suggest Workflow Tool for Chat Agent
```typescript
// Addition to chat API route tools
suggestWorkflow: tool({
  description: 'Suggest a relevant guided workflow to the user based on their question or situation',
  inputSchema: z.object({
    workflowType: z.enum(['dispute', 'credit_card', 'mortgage'])
      .describe('The type of workflow to suggest'),
    reason: z.string().describe('Why this workflow is relevant to the user'),
  }),
  execute: async ({ workflowType, reason }) => {
    return { workflowType, reason, url: `/dashboard/workflows/new?type=${workflowType}` };
  },
}),
```

### Contextual Chat Panel (Sheet)
```typescript
// src/features/workflows/components/ContextualHelp.tsx
'use client';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
// Embed a lightweight chat that passes workflow step context

interface ContextualHelpProps {
  open: boolean;
  onClose: () => void;
  workflowType: string;
  stepName: string;
  stepData: Record<string, unknown>;
}

export function ContextualHelp({ open, onClose, workflowType, stepName, stepData }: ContextualHelpProps) {
  // Uses existing chat infrastructure with additional system context
  // about which workflow step the user is on
  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-96">
        <SheetTitle>Ask about this step</SheetTitle>
        {/* Embed chat component with workflow context */}
      </SheetContent>
    </Sheet>
  );
}
```

## Recommended Workflow Step Definitions

### Dispute Workflow (4 steps)
1. **Select Charge** - Pick the transaction/issue to dispute (pre-filled from detected issues if deep-linked)
2. **Gather Evidence** - Review transaction details, related fees, add notes (auto-populated from Plaid)
3. **Review Case** - Summary of dispute evidence and applicable regulations
4. **Take Action** - Choose path: file CFPB complaint (hands off to complaint system) or dispute directly with bank (provides template letter)

### Credit Card Workflow (4 steps)
1. **Assess Needs** - What matters most? (rewards, low APR, no annual fee, balance transfer) Pre-filled from current card analysis if available
2. **Set Preferences** - Spending patterns, credit score range, specific requirements (auto-populated from Plaid spending)
3. **Compare Cards** - Embedded ComparisonTable filtered to credit cards, personalized by preferences
4. **Review Selection** - Summary of top picks with company report cards and next steps to apply

### Mortgage Workflow (4 steps)
1. **Assess Readiness** - Financial snapshot: income, debt, savings (auto-populated from Plaid balances)
2. **Explore Market** - HMDA data benchmarks for user's area: approval rates, median rates, lender patterns
3. **Review Profile** - How user's profile compares to approved applicants in their area
4. **Next Steps** - Checklist of preparation steps, documents needed, company report cards for lenders

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Multi-page forms with URL state | React state wizard with DB persistence | Standard pattern | Clean UX, resumable |
| Separate save button | Auto-save on step transition | UX best practice | Reduced data loss |
| Static workflow content | AI-personalized slots in fixed templates | AI SDK v6 | Dynamic but structured |

## Open Questions

1. **ComparisonTable import path**
   - What we know: Feature-to-feature imports are banned; ComparisonTable lives in recommendations feature
   - What's unclear: Whether to move it to shared or make an exception
   - Recommendation: Move ComparisonTable, MiniReportCard, and AdvocacyDisclosure to `src/shared/` since they are presentational components used across features

2. **Contextual chat panel message persistence**
   - What we know: Main chat persists messages; contextual help is ephemeral per step
   - What's unclear: Whether contextual chat messages should persist across step visits
   - Recommendation: Keep contextual chat ephemeral (no persistence). It is help, not conversation history.

3. **Workflow instance cleanup**
   - What we know: Multiple instances allowed, abandoned workflows accumulate
   - What's unclear: Whether to auto-archive or clean up old incomplete workflows
   - Recommendation: Defer cleanup to v2. Show all workflows on listing page sorted by updatedAt.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest (jsdom environment) |
| Config file | `finally/vitest.config.ts` |
| Quick run command | `cd finally && npx vitest run --reporter=verbose` |
| Full suite command | `cd finally && npx vitest run` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| WORKFLOW-01 | Dispute workflow creation with issue pre-fill and complaint handoff | unit | `cd finally && npx vitest run tests/workflows/dispute-workflow.test.ts -x` | Wave 0 |
| WORKFLOW-02 | Credit card workflow with agreement data integration | unit | `cd finally && npx vitest run tests/workflows/credit-card-workflow.test.ts -x` | Wave 0 |
| WORKFLOW-03 | Mortgage workflow with HMDA data integration | unit | `cd finally && npx vitest run tests/workflows/mortgage-workflow.test.ts -x` | Wave 0 |
| WORKFLOW-04 | Plaid data auto-population and manual fallback | unit | `cd finally && npx vitest run tests/workflows/workflow-helpers.test.ts -x` | Wave 0 |
| WORKFLOW-05 | Progress tracking, auto-save, and resume | unit | `cd finally && npx vitest run tests/workflows/workflow-queries.test.ts -x` | Wave 0 |

### Sampling Rate
- **Per task commit:** `cd finally && npx vitest run tests/workflows/ --reporter=verbose`
- **Per wave merge:** `cd finally && npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/workflows/` directory -- new test directory needed
- [ ] `tests/workflows/dispute-workflow.test.ts` -- covers WORKFLOW-01
- [ ] `tests/workflows/credit-card-workflow.test.ts` -- covers WORKFLOW-02
- [ ] `tests/workflows/mortgage-workflow.test.ts` -- covers WORKFLOW-03
- [ ] `tests/workflows/workflow-helpers.test.ts` -- covers WORKFLOW-04
- [ ] `tests/workflows/workflow-queries.test.ts` -- covers WORKFLOW-05

## Sources

### Primary (HIGH confidence)
- Codebase analysis: `src/features/` module structure, `src/shared/db/schema/` tables, existing component patterns
- `src/shared/db/schema/complaints.ts` -- jsonb statusHistory pattern for state tracking
- `src/features/recommendations/components/ComparisonTable.tsx` -- reusable comparison component
- `src/features/chat/lib/tools.ts` -- existing tool calling pattern for AI agent
- `src/app/api/chat/route.ts` -- AI SDK v6 streamText + tool pattern
- `src/features/design-system/components/app-shell.tsx` -- navLinks array for adding Workflows nav item

### Secondary (MEDIUM confidence)
- Workflow step definitions are recommended based on CONTEXT.md requirements and CFPB process knowledge

### Tertiary (LOW confidence)
- None

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- all libraries already in project, no new dependencies
- Architecture: HIGH -- follows established feature module pattern, schema pattern proven by complaints
- Pitfalls: HIGH -- derived from actual codebase analysis (feature import rules, Plaid data freshness)

**Research date:** 2026-03-17
**Valid until:** 2026-04-17 (stable stack, no external dependencies changing)
