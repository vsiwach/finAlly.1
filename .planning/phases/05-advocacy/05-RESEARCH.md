# Phase 5: Advocacy - Research

**Researched:** 2026-03-16
**Domain:** Complaint drafting, portal submission guidance, complaint tracking, escalation, advocacy-ranked product recommendations
**Confidence:** HIGH

## Summary

Phase 5 adds two major feature modules -- `complaints` and `recommendations` -- that build on all four prior phases. The complaint flow starts from detected issues (Phase 4), drafts AI narratives using transaction evidence and CFPB data, guides users through the CFPB portal, tracks status manually, and suggests escalation paths. Recommendations rank financial products by consumer outcomes using CFPB complaint data and credit card agreement terms already in the database.

The architecture is well-constrained by existing patterns: Drizzle schemas in `src/shared/db/schema/`, feature modules in `src/features/`, API routes in `src/app/api/`, and AI operations via Vercel AI SDK v6 `streamText()` with tool calling. No new external dependencies are needed -- all functionality builds on the existing stack (Next.js 14, Drizzle, Neon, AI SDK v6, Anthropic Claude, shadcn/ui).

The main complexity is in the AI narrative generation (structuring complaint drafts with evidence, regulations, and CFPB stats) and the recommendation ranking engine (category-specific formulas using complaint data + agreement terms). Both are solvable with the existing tool-calling AI agent pattern and Drizzle queries against existing data.

**Primary recommendation:** Split into three waves -- (1) complaint schema + drafting + editor, (2) portal guidance + tracking + escalation, (3) recommendations page with comparison tables.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- One-click "Draft Complaint" button on each detected issue card -- immediately generates AI narrative and opens editor
- Complaints only from detected issues (no manual filing) -- keeps flow evidence-backed
- Side-by-side editor layout: evidence panel on left (transactions, dates, amounts), editable narrative on right
- AI draft includes: issue details + relevant regulations (TILA, FCRA, etc.) + CFPB complaint stats for the company + suggested resolution (refund amount, fee reversal, rate adjustment)
- Educational/advocacy framing maintained -- "potential concern" not "violation"
- No automated submission (no public API exists) -- guided portal preparation only
- Manual status updates via simple dropdown (submitted, company responded, resolved, etc.)
- Complaints tab in the main dashboard -- alongside issues and accounts
- Simple status list: status badge + date for each update
- AI-recommended escalation paths -- agent analyzes specific situation and recommends best escalation path
- Can include CFPB escalation options, state AG, BBB, social media, small claims -- AI picks based on context
- All consumer finance categories: credit cards, banking, loans, mortgages
- Comparison table layout -- side-by-side (2-3 products) with rows for fees, rates, complaint score, features
- Dedicated /recommendations page in main nav
- Category-specific ranking formulas
- Each recommendation shows embedded company CFPB complaint report card
- Explicit disclosure that recommendations are advocacy-based, not commission-based (RECS-04)

### Claude's Discretion
- Portal submission guidance UX (wizard, checklist, or inline instructions)
- Exact complaint narrative structure and sections
- Recommendation data sourcing strategy per category
- Specific ranking formula weights per product category
- Personalization logic for recommendations based on user's financial profile
- How escalation suggestions are surfaced (inline on complaint detail, via chat agent, or both)

### Deferred Ideas (OUT OF SCOPE)
None -- discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| COMPLAINT-01 | User can initiate a complaint from any detected issue with one click | "Draft Complaint" button on IssueCard, creates complaint record linked to detectedIssue |
| COMPLAINT-02 | AI drafts complaint narrative using issue details, Plaid evidence, and regulations | streamText() with complaint-drafting system prompt + existing searchCfpbKnowledge/lookupComplaints tools |
| COMPLAINT-03 | User can review and edit AI-drafted complaint before submission | Side-by-side editor: evidence panel + editable textarea with auto-save |
| COMPLAINT-04 | System provides step-by-step guidance through CFPB portal submission | Checklist component mapping CFPB portal's 5 steps with pre-filled data hints |
| COMPLAINT-05 | User can track complaint status and receive updates | complaints table with statusHistory JSONB, manual dropdown updates, complaints dashboard tab |
| COMPLAINT-06 | System suggests escalation paths when companies fail to respond | AI agent tool that analyzes complaint age, company response, issue type to recommend escalation |
| RECS-01 | Recommendations ranked by consumer outcomes, not commissions | Ranking engine using companyStats (complaint rates, timely response, dispute rates) + product terms |
| RECS-02 | Recommendations personalized to user's financial profile | Use Plaid account types, balances, detected issues to filter/weight relevant categories |
| RECS-03 | Each recommendation shows company CFPB complaint report card | Embed existing ReportCard component (or mini variant) in comparison table rows |
| RECS-04 | System explicitly discloses advocacy-based, not commission-based | Static disclosure banner at top of recommendations page + per-recommendation badge |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Next.js | 14+ (App Router) | Framework | Already in use, all routes follow App Router conventions |
| Drizzle ORM | latest | Database | Already in use, schema in `src/shared/db/schema/` |
| Neon Postgres | - | Database | Already in use via `@neondatabase/serverless` |
| AI SDK v6 | 6.x | AI operations | Already in use for chat, streamText + tool calling |
| @ai-sdk/anthropic | latest | Model provider | Already in use, Claude for narrative generation |
| shadcn/ui | latest | UI components | Already in use, card/badge/button/select/table/sheet/textarea available |
| Zod | latest | Validation | Already in use for tool inputSchema definitions |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| lucide-react | latest | Icons | Already in use for issue type icons, add complaint/recommendation icons |

### Alternatives Considered
None -- this phase uses only existing project dependencies. No new libraries needed.

**Installation:**
```bash
# No new packages needed. All dependencies already installed.
```

## Architecture Patterns

### Recommended Project Structure
```
src/
├── features/
│   ├── complaints/
│   │   ├── lib/
│   │   │   ├── complaint-queries.ts    # Drizzle CRUD for complaints table
│   │   │   ├── complaint-drafter.ts    # AI narrative generation logic
│   │   │   ├── escalation-analyzer.ts  # AI escalation path analysis
│   │   │   ├── portal-steps.ts         # CFPB portal step definitions and data mapping
│   │   │   └── types.ts               # TypeScript types for complaints
│   │   └── components/
│   │       ├── ComplaintEditor.tsx      # Side-by-side evidence + narrative editor
│   │       ├── ComplaintsList.tsx       # Complaints dashboard tab listing
│   │       ├── ComplaintDetail.tsx      # Single complaint view with status + escalation
│   │       ├── PortalGuide.tsx          # Step-by-step CFPB portal checklist
│   │       └── EscalationCard.tsx       # AI-recommended escalation display
│   ├── recommendations/
│   │   ├── lib/
│   │   │   ├── ranking-engine.ts       # Category-specific ranking formulas
│   │   │   ├── recommendation-queries.ts # Fetch products + complaint data
│   │   │   ├── personalization.ts      # User profile-based filtering/weighting
│   │   │   └── types.ts               # TypeScript types for recommendations
│   │   └── components/
│   │       ├── RecommendationsPage.tsx  # Main recommendations layout with category tabs
│   │       ├── ComparisonTable.tsx      # Side-by-side product comparison
│   │       ├── ProductCard.tsx          # Individual product in comparison
│   │       ├── MiniReportCard.tsx       # Compact report card for embedding
│   │       └── AdvocacyDisclosure.tsx   # Advocacy-based disclosure banner
│   └── detection/
│       └── components/
│           └── IssueCard.tsx            # MODIFY: Add "Draft Complaint" button
├── shared/
│   └── db/
│       └── schema/
│           └── complaints.ts           # NEW: complaints + complaintStatusHistory tables
├── app/
│   ├── (auth)/
│   │   └── dashboard/
│   │       ├── complaints/
│   │       │   ├── page.tsx            # Complaints list page
│   │       │   └── [id]/
│   │       │       └── page.tsx        # Complaint detail + editor
│   │       └── recommendations/
│   │           └── page.tsx            # Recommendations page (or top-level /recommendations)
│   └── api/
│       ├── complaints/
│       │   ├── route.ts               # GET list, POST create from issue
│       │   ├── [id]/
│       │   │   └── route.ts           # GET detail, PATCH update narrative/status
│       │   └── draft/
│       │       └── route.ts           # POST: AI narrative generation (streaming)
│       ├── escalation/
│       │   └── route.ts               # POST: AI escalation analysis
│       └── recommendations/
│           └── route.ts               # GET: ranked products by category
```

### Pattern 1: Complaint Creation from Detected Issue
**What:** One-click complaint creation reads the detected issue record and creates a complaint record linked to it
**When to use:** When user clicks "Draft Complaint" on an IssueCard
**Example:**
```typescript
// complaints/lib/complaint-queries.ts
export async function createComplaintFromIssue(
  userId: string,
  issueId: string
): Promise<string> {
  // Fetch the detected issue with auth check
  const [issue] = await db
    .select()
    .from(detectedIssues)
    .where(and(eq(detectedIssues.id, issueId), eq(detectedIssues.userId, userId)));

  if (!issue) throw new Error("Issue not found");

  const [complaint] = await db
    .insert(complaints)
    .values({
      userId,
      issueId: issue.id,
      companyName: issue.institutionName,
      product: mapIssueTypeToProduct(issue.type),
      issueType: issue.type,
      narrative: "", // Filled by AI draft step
      evidence: issue.evidence,
      regulation: issue.regulation,
      estimatedImpact: issue.estimatedImpact,
      status: "drafting",
    })
    .returning({ id: complaints.id });

  return complaint.id;
}
```

### Pattern 2: AI Narrative Streaming
**What:** Use streamText() to generate complaint narrative, streamed to the editor
**When to use:** After complaint record created, user sees real-time narrative generation
**Example:**
```typescript
// api/complaints/draft/route.ts
export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { complaintId } = await req.json();
  const complaint = await getComplaint(complaintId, session.user.id);

  const result = streamText({
    model: anthropic("claude-sonnet-4-5-20250514"),
    system: getComplaintDraftingPrompt(),
    messages: [
      {
        role: "user",
        content: buildDraftRequest(complaint),
      },
    ],
    tools: {
      searchCfpbKnowledge: tool({ /* reuse existing */ }),
      lookupComplaints: tool({ /* reuse existing */ }),
    },
    stopWhen: stepCountIs(3),
  });

  return result.toUIMessageStreamResponse();
}
```

### Pattern 3: Recommendation Ranking Engine
**What:** Category-specific scoring formulas using complaint data + product terms
**When to use:** When rendering the recommendations comparison table
**Example:**
```typescript
// recommendations/lib/ranking-engine.ts
interface ProductScore {
  companyName: string;
  productName: string;
  overallScore: number;
  complaintScore: number;
  featureScore: number;
  reportCard: CompanyReportCard;
}

export function rankCreditCards(
  cards: CreditCardWithStats[],
  userProfile: UserFinancialProfile
): ProductScore[] {
  return cards.map(card => {
    // Complaint score (0-100): lower complaints = higher score
    const complaintScore = computeComplaintScore(card.reportCard);
    // Feature score: based on APR, annual fee, late fee relative to user needs
    const featureScore = computeCreditCardFeatureScore(card.terms, userProfile);
    // Weighted: 40% complaint score, 60% feature score
    const overallScore = complaintScore * 0.4 + featureScore * 0.6;
    return { ...card, overallScore, complaintScore, featureScore };
  }).sort((a, b) => b.overallScore - a.overallScore);
}
```

### Anti-Patterns to Avoid
- **Automated CFPB submission:** No public write API exists. Never attempt to POST to CFPB portal programmatically. Guided preparation only.
- **Directive financial advice in narratives:** AI must use advocacy framing ("potential concern", "consumers in similar situations") -- never "you should" or "I recommend"
- **Cross-feature imports:** Recommendations must NOT import from complaints or vice versa. Both import from shared only. Use detection types via shared schema.
- **Heavy client-side data processing:** Ranking computations belong in API routes/server components, not in client components.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| AI narrative generation | Custom prompt chaining | AI SDK v6 streamText() with tools | Handles streaming, tool calls, and step limits correctly |
| Rich text editing | Custom contenteditable | Standard textarea with auto-resize | Complaint narrative is plain text for CFPB portal compatibility |
| CFPB product categories | Manual list | Hardcoded constant from official CFPB product/issue taxonomy | 14 product categories with sub-products -- use official taxonomy |
| Company complaint data | Custom scraper | Existing cfpb-client.ts searchComplaints() + getCompanyAggregations() | Already built and cached in Phase 4 |
| Report card in recommendations | New report card component | Existing ReportCard component (or derive MiniReportCard) | Already renders all needed data |

**Key insight:** This phase is an integration phase -- nearly every building block exists from prior phases. The new work is connecting detection->complaints->AI drafting and companyStats->ranking->recommendations.

## Common Pitfalls

### Pitfall 1: Stale Complaint Narrative After Edit
**What goes wrong:** User edits narrative, navigates away, returns to find AI-generated version instead of their edits
**Why it happens:** Narrative auto-save not implemented or overwritten by re-draft
**How to avoid:** Save narrative on every change (debounced 1s) to the complaints table. Never auto-regenerate after user has edited.
**Warning signs:** Complaint `updatedAt` resets unexpectedly, user complaints about lost edits

### Pitfall 2: CFPB Product/Issue Taxonomy Mismatch
**What goes wrong:** Complaint guidance tells user to select a product category that doesn't exist on the CFPB portal
**Why it happens:** Using internal issue types (excessive_fee, unfavorable_rate) instead of mapping to CFPB's official taxonomy
**How to avoid:** Maintain a mapping from internal issue types to CFPB product categories (Checking/savings, Credit card, Mortgage, etc.) and issue categories. Use the official CFPB form product/issue options document as source of truth.
**Warning signs:** Portal guidance step doesn't match actual CFPB portal options

### Pitfall 3: Recommendation Bias Toward Large Banks
**What goes wrong:** Large banks with high absolute complaint counts get unfairly penalized despite having millions of customers
**Why it happens:** Using raw complaint count instead of complaint rate (per customer or per product)
**How to avoid:** Use complaint volume percentile from companyStats (already computed in industry-averages.ts) rather than raw counts. Weight timely response rate and dispute rate more heavily than volume.
**Warning signs:** All major banks ranked at bottom, small unknown companies ranked at top

### Pitfall 4: Escalation Suggestions Without Context
**What goes wrong:** AI suggests state AG complaints for issues better handled by CFPB, or suggests small claims court for $5 disputes
**Why it happens:** Escalation analyzer doesn't receive enough context about complaint amount, company response, and time elapsed
**How to avoid:** Pass complaint amount, days since submission, company response (if any), issue type, and company's historical CFPB resolution rate to the escalation tool
**Warning signs:** Generic escalation advice that doesn't match the specific situation

### Pitfall 5: Missing Auth Checks on Complaint Operations
**What goes wrong:** User A can view/edit User B's complaints
**Why it happens:** API route checks auth but doesn't verify complaint belongs to the authenticated user
**How to avoid:** Every complaint query must include userId in the WHERE clause (same pattern as detection-queries.ts)
**Warning signs:** Complaint detail page returns data without userId filter

## Code Examples

### Database Schema for Complaints
```typescript
// src/shared/db/schema/complaints.ts
import { pgTable, text, timestamp, real, jsonb, index } from "drizzle-orm/pg-core";
import { users } from "./auth";
import { detectedIssues } from "./detection";
import crypto from "crypto";

export const complaints = pgTable(
  "complaints",
  {
    id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
    userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    issueId: text("issue_id").references(() => detectedIssues.id, { onDelete: "set null" }),
    companyName: text("company_name"),
    product: text("product"),          // CFPB product category
    subProduct: text("sub_product"),   // CFPB sub-product
    issueCategory: text("issue_category"), // CFPB issue category
    narrative: text("narrative").default(""),
    evidence: jsonb("evidence"),       // TransactionEvidence[] from detected issue
    regulation: text("regulation"),
    estimatedImpact: real("estimated_impact"),
    suggestedResolution: text("suggested_resolution"),
    status: text("status").default("drafting").notNull(),
    // status: 'drafting' | 'ready' | 'submitted' | 'company_responded' | 'escalated' | 'resolved'
    statusHistory: jsonb("status_history").default("[]"),
    // Array<{ status: string; date: string; note?: string }>
    submittedAt: timestamp("submitted_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow(),
  },
  (table) => [
    index("complaints_user_idx").on(table.userId),
    index("complaints_status_idx").on(table.status),
    index("complaints_issue_idx").on(table.issueId),
  ]
);
```

### CFPB Portal Step Definitions
```typescript
// complaints/lib/portal-steps.ts
export interface PortalStep {
  number: number;
  title: string;
  description: string;
  fields: PortalField[];
  tips: string[];
}

export interface PortalField {
  name: string;
  value: string;       // Pre-filled from complaint data
  instruction: string; // What to enter on the CFPB portal
}

export const PORTAL_STEPS: PortalStep[] = [
  {
    number: 1,
    title: "Select your product",
    description: "Choose the financial product or service related to your complaint",
    fields: [
      { name: "product", value: "", instruction: "Select the product category" },
      { name: "subProduct", value: "", instruction: "Select the specific type" },
    ],
    tips: ["Match the product to your actual account type, not the issue type"],
  },
  {
    number: 2,
    title: "Describe the issue",
    description: "Select what happened and provide your narrative",
    fields: [
      { name: "issue", value: "", instruction: "Select the issue category" },
      { name: "narrative", value: "", instruction: "Copy your prepared narrative" },
    ],
    tips: ["Your narrative is ready to paste -- it includes evidence and regulations"],
  },
  {
    number: 3,
    title: "Publication consent",
    description: "Choose whether to publish your complaint narrative",
    fields: [],
    tips: [
      "Publishing helps other consumers identify patterns",
      "CFPB removes personal information before publishing",
    ],
  },
  {
    number: 4,
    title: "Company information",
    description: "Identify the company and provide account details",
    fields: [
      { name: "company", value: "", instruction: "Enter the company name" },
      { name: "accountNumber", value: "", instruction: "Your account number (optional)" },
    ],
    tips: ["Use the exact legal name shown on your statements"],
  },
  {
    number: 5,
    title: "Your information",
    description: "Provide your contact details for CFPB follow-up",
    fields: [],
    tips: [
      "Use the email you check regularly for status updates",
      "CFPB will send you a tracking number after submission",
    ],
  },
];
```

### CFPB Product Category Mapping
```typescript
// complaints/lib/types.ts
// Maps internal issue types to CFPB product categories
export const ISSUE_TO_CFPB_PRODUCT: Record<string, { product: string; subProducts: string[] }> = {
  excessive_fee: {
    product: "Checking or savings account",
    subProducts: ["Checking account", "Savings account", "CD", "Other banking product or service"],
  },
  unfavorable_rate: {
    product: "Credit card",
    subProducts: ["General-purpose credit card or charge card", "Store credit card"],
  },
  suspicious_pattern: {
    product: "Checking or savings account",
    subProducts: ["Checking account"],
  },
  compliance_flag: {
    product: "Credit reporting or other personal consumer reports",
    subProducts: ["Credit reporting", "Other personal consumer report"],
  },
};

// Full CFPB product taxonomy for recommendations
export const CFPB_PRODUCTS = [
  "Checking or savings account",
  "Credit card",
  "Credit reporting or other personal consumer reports",
  "Debt collection",
  "Debt or credit management",
  "Money transfer, virtual currency, or money service",
  "Mortgage",
  "Payday loan, title loan, personal loan, or advance loan",
  "Prepaid card",
  "Student loan",
  "Vehicle loan or lease",
] as const;
```

### Recommendation Personalization from Plaid Data
```typescript
// recommendations/lib/personalization.ts
export interface UserFinancialProfile {
  hasCheckingAccount: boolean;
  hasCreditCard: boolean;
  hasMortgage: boolean;
  hasStudentLoan: boolean;
  totalBalance: number;
  avgMonthlySpend: number;
  detectedIssueTypes: string[];
  connectedInstitutions: string[];
}

export async function buildUserProfile(userId: string): Promise<UserFinancialProfile> {
  // Query plaidAccounts joined with plaidItems for this user
  // Aggregate account types, balances, recent transaction spend
  // Query detectedIssues for issue types
  // Return profile for ranking personalization
}
```

### Complaint Narrative System Prompt
```typescript
// complaints/lib/complaint-drafter.ts
export function getComplaintDraftingPrompt(): string {
  return `You are a consumer advocacy assistant helping draft a complaint narrative for the CFPB Consumer Complaint Database.

CRITICAL RULES:
1. Use factual, evidence-based language. Reference specific dates, amounts, and transaction details.
2. Frame issues as "potential concerns" -- never say "violation" or "illegal".
3. Cite relevant regulations by name (TILA, FCRA, FDCPA, EFTA, ECOA) and explain what they protect.
4. Include CFPB complaint statistics for the company when available.
5. End with a clear, specific resolution request (refund amount, fee reversal, rate adjustment).
6. Keep the tone professional and factual -- this is advocacy, not anger.
7. Structure: Introduction > Issue Description > Evidence > Regulatory Context > Resolution Request.

BANNED PHRASES:
- "violation", "illegal", "criminal"
- "you must", "demand"
- Any threatening language

The consumer will provide issue details, transaction evidence, and the company name. Use the available tools to look up CFPB knowledge and company complaint history to strengthen the narrative.`;
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| CFPB complaint form (pre-Aug 2023) | Updated product/issue taxonomy (Aug 2023) | August 2023 | Must use current CFPB product categories, not old ones |
| AI SDK v4/v5 parameters | AI SDK v6 inputSchema, stopWhen, toUIMessageStreamResponse | 2025 | All AI code must use v6 API |
| Manual complaint writing | AI-assisted drafting with evidence | N/A | Core innovation of this phase |

**Deprecated/outdated:**
- CFPB product categories prior to August 2023 (the "Credit card or prepaid card" merged product was split into "Credit card" and "Prepaid card")

## Open Questions

1. **Recommendation data completeness for non-credit-card categories**
   - What we know: Credit card agreement data is ingested from CFPB. CFPB complaint data exists for all product categories. HMDA data exists for mortgages.
   - What's unclear: Banking and loan product features (rates, fees) are not systematically ingested from any source. Only complaint-based ranking is possible for these categories.
   - Recommendation: For credit cards, use agreement terms + complaints. For mortgages, use HMDA data + complaints. For banking/loans, use complaint data only with a note that feature comparison is limited. This matches the CONTEXT.md discretion area.

2. **Escalation path data sources**
   - What we know: CFPB escalation is well-documented. State AG contact information varies by state.
   - What's unclear: Whether to maintain a state AG directory or generate advice dynamically.
   - Recommendation: Let the AI agent recommend escalation paths based on the situation. Include CFPB, state AG (mention the user's state if known), BBB, and social media as options. No need for a comprehensive directory -- the AI has sufficient training knowledge of escalation channels.

3. **Narrative storage size**
   - What we know: CFPB allows up to 3,900 characters in the consumer narrative field.
   - What's unclear: Whether to enforce this limit in the editor or just warn.
   - Recommendation: Show a character count with warning at 3,500 and hard limit at 3,900. Inform user that CFPB portal has this limit.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest (jsdom) |
| Config file | `finally/vitest.config.ts` |
| Quick run command | `cd finally && npx vitest run --reporter=verbose` |
| Full suite command | `cd finally && npx vitest run` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| COMPLAINT-01 | Create complaint from detected issue | unit | `cd finally && npx vitest run tests/complaints/complaint-queries.test.ts -t "create from issue" -x` | Wave 0 |
| COMPLAINT-02 | AI drafts narrative with evidence + regulations | unit | `cd finally && npx vitest run tests/complaints/complaint-drafter.test.ts -x` | Wave 0 |
| COMPLAINT-03 | Editor saves narrative changes | unit | `cd finally && npx vitest run tests/complaints/complaint-editor.test.tsx -x` | Wave 0 |
| COMPLAINT-04 | Portal steps map to CFPB categories | unit | `cd finally && npx vitest run tests/complaints/portal-steps.test.ts -x` | Wave 0 |
| COMPLAINT-05 | Status update with history tracking | unit | `cd finally && npx vitest run tests/complaints/complaint-queries.test.ts -t "status" -x` | Wave 0 |
| COMPLAINT-06 | Escalation analyzer returns paths | unit | `cd finally && npx vitest run tests/complaints/escalation.test.ts -x` | Wave 0 |
| RECS-01 | Ranking by consumer outcomes | unit | `cd finally && npx vitest run tests/recommendations/ranking-engine.test.ts -x` | Wave 0 |
| RECS-02 | Personalized recommendations | unit | `cd finally && npx vitest run tests/recommendations/personalization.test.ts -x` | Wave 0 |
| RECS-03 | Report card embedded in recommendations | unit | `cd finally && npx vitest run tests/recommendations/comparison-table.test.tsx -x` | Wave 0 |
| RECS-04 | Advocacy disclosure present | unit | `cd finally && npx vitest run tests/recommendations/advocacy-disclosure.test.tsx -x` | Wave 0 |

### Sampling Rate
- **Per task commit:** `cd finally && npx vitest run --reporter=verbose`
- **Per wave merge:** `cd finally && npx vitest run`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/complaints/complaint-queries.test.ts` -- covers COMPLAINT-01, COMPLAINT-05
- [ ] `tests/complaints/complaint-drafter.test.ts` -- covers COMPLAINT-02
- [ ] `tests/complaints/complaint-editor.test.tsx` -- covers COMPLAINT-03
- [ ] `tests/complaints/portal-steps.test.ts` -- covers COMPLAINT-04
- [ ] `tests/complaints/escalation.test.ts` -- covers COMPLAINT-06
- [ ] `tests/recommendations/ranking-engine.test.ts` -- covers RECS-01
- [ ] `tests/recommendations/personalization.test.ts` -- covers RECS-02
- [ ] `tests/recommendations/comparison-table.test.tsx` -- covers RECS-03
- [ ] `tests/recommendations/advocacy-disclosure.test.tsx` -- covers RECS-04

## Sources

### Primary (HIGH confidence)
- Existing codebase: `src/features/detection/`, `src/features/company-intel/`, `src/features/chat/`, `src/shared/db/schema/` -- all patterns verified by reading actual code
- CFPB Consumer Complaint Form Product and Issue Options (August 2023) -- official CFPB PDF documenting product taxonomy
- CFPB complaint portal at https://www.consumerfinance.gov/complaint/ -- verified 5-step submission process
- AI SDK v6 patterns verified from existing `src/app/api/chat/route.ts` -- streamText, tool, inputSchema, stopWhen, toUIMessageStreamResponse

### Secondary (MEDIUM confidence)
- [CFPB complaint submission guide (Bankrate)](https://www.bankrate.com/banking/how-to-file-a-complaint-with-the-cfpb/) -- verified portal steps align with official CFPB site
- [CFPB Consumer Complaint Program](https://www.consumerfinance.gov/compliance/consumer-complaint-program/) -- company response timeline (15-60 days)
- [CFPB complaint filing guide](https://www.getgen.ai/post/mastering-cfpb-complaints-your-essential-guide-to-filing-and-follow-up) -- escalation paths and follow-up guidance

### Tertiary (LOW confidence)
- CFPB narrative character limit (3,900 chars) -- commonly cited but not verified against current portal

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - all libraries already in use, no new dependencies
- Architecture: HIGH - follows established project patterns exactly (feature modules, API routes, Drizzle schemas)
- Pitfalls: HIGH - based on direct codebase analysis and CFPB portal documentation
- CFPB portal steps: MEDIUM - verified from multiple sources but portal may have changed
- Recommendation ranking formulas: MEDIUM - category weights are discretionary, validated against common patterns

**Research date:** 2026-03-16
**Valid until:** 2026-04-16 (stable -- no fast-moving dependencies)
