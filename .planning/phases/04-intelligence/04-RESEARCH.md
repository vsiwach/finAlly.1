# Phase 4: Intelligence - Research

**Researched:** 2026-03-16
**Domain:** Misbehavior detection engine, CFPB company report cards
**Confidence:** HIGH

## Summary

Phase 4 splits into two distinct subsystems: (1) a misbehavior detection engine that scans Plaid transaction data for excessive fees, unfavorable rates, suspicious patterns, and compliance red flags, and (2) a company intelligence system that builds CFPB complaint-based report cards for any financial institution. Both subsystems build on existing infrastructure -- the Plaid transaction schema (with `categoryPrimary`, `categoryDetailed`, `merchantName`, `amount`), the `companyStats` table already populated by the data pipeline, and the `cfpb-client.ts` with `searchComplaints()` and `suggestCompany()`.

The detection engine is purely rule-based pattern matching over transaction data. No ML needed. Plaid's personal_finance_category taxonomy gives us `BANK_FEES_OVERDRAFT_FEES`, `BANK_FEES_INSUFFICIENT_FUNDS`, `BANK_FEES_ATM_FEES`, `BANK_FEES_INTEREST_CHARGE`, `BANK_FEES_FOREIGN_TRANSACTION_FEES`, and `BANK_FEES_OTHER_BANK_FEES` as primary signals. For APR/rate analysis (DETECT-02), the current Plaid integration only uses `Products.Transactions` -- adding `Products.Liabilities` would provide actual APR data but adds scope. A pragmatic approach: detect interest charge frequency/amounts from transactions and compare to market averages, flag when disproportionate.

The company report card system is mostly a read-through to the existing CFPB Complaints API with presentation logic. The `companyStats` table already stores top-50 companies with complaint volume, timely response rate, dispute rate, top products/issues, and response breakdown. For on-demand lookup (COMPANY-01), we can query the CFPB API live with `getCompanyAggregations()` and cache results. For auto-scoring connected institutions (COMPANY-04), we match `plaidItems.institutionName` against CFPB company names.

**Primary recommendation:** Build detection as a set of pure-function rule detectors that take transactions + accounts and return typed `DetectedIssue` objects. Run detection on transaction sync (after webhook) and on-demand. Store issues in a `detected_issues` table. Company report cards use the existing CFPB API + `companyStats` table with a caching layer for on-demand lookups.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| DETECT-01 | Scan transactions for excessive fees (overdraft, hidden charges, unusual fee patterns) compared to industry norms | Plaid PFC taxonomy provides 6 BANK_FEES subcategories. Industry norms: avg overdraft $35, CFPB cap $5 (Oct 2025). Rule-based detection on `categoryPrimary = 'BANK_FEES'` transactions. |
| DETECT-02 | Analyze APR and rates against market averages, flag unfavorable terms | Current Plaid setup has Transactions only (no Liabilities product). Detect via `BANK_FEES_INTEREST_CHARGE` transaction amounts. Avg credit card APR ~21-24% (Q4 2025). Compare interest charges against balance to estimate effective rate. |
| DETECT-03 | Identify suspicious patterns (unauthorized charges, duplicate billing, unexplained debits) | Pattern detectors: duplicate amount+merchant within short window, charges on accounts user doesn't recognize, unusual out-of-pattern amounts. Pure transaction analysis. |
| DETECT-04 | Flag potential compliance violations (TILA, FCRA, FDCPA) based on transaction patterns | Cross-reference institution against `nonbankRegistry` enforcement actions. Flag FDCPA-pattern debt collection charges. Caveat: transaction data alone cannot definitively identify compliance violations -- flag as "potential" with educational context. |
| DETECT-05 | In-app alerts when misbehavior detected with clear explanation | `detected_issues` table + issues API endpoint. Real-time detection runs post-sync. Alert UI component with severity, explanation, and recommended action. |
| DETECT-06 | Prioritized issues dashboard | Issues page showing all detected issues sorted by severity/recency. Grouping by institution, filtering by type. Summary stats (total issues, total potential savings). |
| COMPANY-01 | Look up any financial company's CFPB complaint report card | Use existing `suggestCompany()` for autocomplete + `getCompanyAggregations()` for data. Cache in `companyStats` table (upsert on lookup). |
| COMPANY-02 | Report card shows complaint volume, resolution rates, timely response rates, common complaint categories | All available from CFPB API aggregations: `company_response` buckets, `timely` buckets, `product` buckets, `issue` buckets. Already stored in `companyStats` schema. |
| COMPANY-03 | Compare company metrics against industry averages | Compute industry averages from `companyStats` table (all 50 companies). Display as comparison bars/charts on report card. |
| COMPANY-04 | Connected institutions automatically scored with report card data | On Plaid item connection, look up `institutionName` in `companyStats` or query CFPB API. Store link in new `institution_scores` or directly on `plaidItems`. |
</phase_requirements>

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| drizzle-orm | ^0.45.1 | DB schema + queries for detected_issues, company data | Already in project, type-safe queries |
| zod | ^4.3.6 | Validate detection rule inputs/outputs | Already in project, runtime type safety |
| date-fns | ^4.1.0 | Date math for time-window pattern detection | Already in project |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| plaid | ^41.4.0 | Transaction data source (already integrated) | Detection runs post-sync |
| lucide-react | ^0.577.0 | Icons for alert severity, issue types | UI components |
| @base-ui/react | ^1.3.0 | Tabs, dialogs for report card + issues dashboard | UI primitives |

### No New Dependencies Needed
The entire phase can be built with existing dependencies. Detection is pure TypeScript logic over existing Plaid data. Company intelligence uses the existing CFPB client. No new npm packages required.

## Architecture Patterns

### Recommended Project Structure
```
src/features/detection/
  lib/
    detectors/
      fee-detector.ts          # DETECT-01: fee pattern rules
      rate-detector.ts         # DETECT-02: APR/interest analysis
      suspicious-detector.ts   # DETECT-03: duplicates, unauthorized
      compliance-detector.ts   # DETECT-04: regulation red flags
      index.ts                 # orchestrator: runs all detectors
    detection-engine.ts        # main entry: fetch data, run detectors, store results
    detection-queries.ts       # DB queries for detected_issues table
  components/
    IssuesDashboard.tsx        # DETECT-06: prioritized list
    IssueCard.tsx              # Single issue with explanation + action
    IssueBanner.tsx            # DETECT-05: alert banner for new issues

src/features/company-intel/
  lib/
    report-card.ts             # COMPANY-01/02: fetch + format company data
    industry-averages.ts       # COMPANY-03: compute averages from companyStats
    institution-scorer.ts      # COMPANY-04: auto-score connected institutions
  components/
    CompanySearch.tsx           # COMPANY-01: autocomplete company lookup
    ReportCard.tsx             # COMPANY-02/03: complaint stats + comparison
    InstitutionScores.tsx      # COMPANY-04: connected accounts scores
```

### Pattern 1: Pure Function Detectors
**What:** Each detector is a pure function: `(transactions, accounts, context) => DetectedIssue[]`
**When to use:** All DETECT-01 through DETECT-04 implementations
**Example:**
```typescript
// Each detector follows this interface
interface DetectorContext {
  industryAverages: IndustryAverages;
  enforcementActions: EnforcementAction[];
  lookbackDays: number;
}

interface DetectedIssue {
  type: 'excessive_fee' | 'unfavorable_rate' | 'suspicious_pattern' | 'compliance_flag';
  severity: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  evidence: TransactionEvidence[];
  estimatedImpact: number | null; // dollars
  regulation?: string; // TILA, FCRA, FDCPA
  institutionName: string;
  detectedAt: Date;
}

type Detector = (
  transactions: TransactionRow[],
  accounts: PlaidAccount[],
  context: DetectorContext
) => DetectedIssue[];
```

### Pattern 2: Detection Trigger Points
**What:** Detection runs at two trigger points -- post-sync webhook and on-demand
**When to use:** DETECT-05 (alerts require detection to have run)
```typescript
// 1. Post-sync: after syncTransactions() completes in webhook handler
// 2. On-demand: user visits issues dashboard or connects new account
// Both call the same detection-engine.ts entry point
async function runDetection(userId: string): Promise<DetectedIssue[]> {
  const transactions = await getTransactions(userId, { limit: 1000 });
  const accounts = await getAccountsGroupedByInstitution(userId);
  const context = await buildDetectorContext();

  const allDetectors = [detectFees, detectRates, detectSuspicious, detectCompliance];
  const issues = allDetectors.flatMap(d => d(transactions.transactions, accounts, context));

  await persistNewIssues(userId, issues);
  return issues;
}
```

### Pattern 3: Company Data with Cache-Through
**What:** Check `companyStats` first, fetch from CFPB API on miss, upsert to cache
**When to use:** COMPANY-01 on-demand lookups
```typescript
async function getCompanyReportCard(companyName: string) {
  // 1. Check cached data (< 7 days old)
  const cached = await db.select().from(companyStats)
    .where(and(
      eq(companyStats.companyName, companyName),
      gte(companyStats.lastUpdated, sevenDaysAgo)
    ));

  if (cached.length > 0) return formatReportCard(cached[0]);

  // 2. Fetch fresh from CFPB API
  const fresh = await getCompanyAggregations(companyName);
  // 3. Upsert to companyStats
  // 4. Return formatted report card
}
```

### Anti-Patterns to Avoid
- **Running detection on every page load:** Detection is expensive (scans all transactions). Run only on sync completion or explicit user action. Cache results in `detected_issues` table.
- **Hard-coding fee thresholds:** Use a configuration object for fee thresholds (e.g., `MAX_REASONABLE_OVERDRAFT_FEE = 35`). Makes it easy to update as regulations change.
- **Presenting detections as legal conclusions:** Always frame as "potential" issues with educational context. The app is advocacy, not legal advice.
- **Blocking the sync webhook on detection:** Run detection async after sync completes. Don't delay transaction data availability.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Company name matching | Fuzzy string matching | CFPB `suggestCompany()` API | Already built, handles legal entity name variations |
| Transaction categorization | Custom fee classifier | Plaid `categoryPrimary` / `categoryDetailed` | Plaid's PFC taxonomy already classifies BANK_FEES with 6 subcategories |
| Date/time window calculations | Manual date arithmetic | `date-fns` (already in project) | Edge cases with timezones, month boundaries |
| Industry average APR data | Custom data collection | Hardcoded reference table updated quarterly | Federal Reserve publishes quarterly; scraping is fragile |

**Key insight:** The detection engine's value is in the rules and presentation, not data processing. Plaid already categorizes fees. CFPB already aggregates complaints. The job is connecting these existing signals to the user with clear advocacy framing.

## Common Pitfalls

### Pitfall 1: Institution Name Mismatch
**What goes wrong:** Plaid returns "Chase" but CFPB uses "JPMORGAN CHASE & CO." -- auto-scoring fails silently
**Why it happens:** CFPB uses official legal entity names, Plaid uses consumer-facing names
**How to avoid:** Build a name mapping table for top institutions. Use `suggestCompany()` as fallback for fuzzy matching. Store the resolved CFPB company name on the plaidItem.
**Warning signs:** COMPANY-04 auto-scoring returns null for major banks

### Pitfall 2: Fee Detection False Positives
**What goes wrong:** Legitimate charges flagged as "suspicious" (e.g., annual credit card fee, valid wire transfer fee)
**Why it happens:** Not all fees are misbehavior -- some are disclosed terms the user agreed to
**How to avoid:** Categorize detected issues by confidence. High confidence = patterns clearly exceeding norms (e.g., 5 overdraft fees in a week). Medium = unusual but possibly legitimate. Low = informational only. Let the user dismiss/acknowledge issues.
**Warning signs:** Users dismissing most alerts (means too many false positives)

### Pitfall 3: Stale Company Data
**What goes wrong:** Report card shows 2-year-old complaint data, misleading the user
**Why it happens:** `companyStats` only refreshed on cron (daily/weekly), and CFPB API data itself can lag
**How to avoid:** Show "data as of" date on every report card. Set a cache TTL (7 days) and refresh on access if stale. Display the date range of complaint data.
**Warning signs:** `lastUpdated` timestamps older than 14 days

### Pitfall 4: Overreaching on Compliance Flags
**What goes wrong:** App claims a bank "violated TILA" based only on transaction patterns, which is legally inaccurate
**Why it happens:** Transaction data alone cannot prove compliance violations -- it can only suggest patterns worth investigating
**How to avoid:** Frame DETECT-04 as "patterns that MAY indicate issues worth investigating" with links to relevant CFPB resources. Never use "violation" -- use "potential concern" or "pattern worth reviewing."
**Warning signs:** Language that could be construed as legal advice or accusation

### Pitfall 5: APR Estimation Inaccuracy
**What goes wrong:** Estimated APR from transaction interest charges is wildly wrong because it doesn't account for promotional rates, balance transfers, etc.
**Why it happens:** Without Liabilities API, we're inferring rates from charges
**How to avoid:** Present rate analysis as "estimated effective interest cost" not "your APR." Show the calculation transparently. Flag that actual APR may differ.
**Warning signs:** Estimated rates that are > 40% or < 5% (likely calculation error)

## Code Examples

### Fee Detection Rule (DETECT-01)
```typescript
// Detector for excessive bank fees
interface FeeThresholds {
  maxOverdraftFee: number;       // $35 industry avg, $5 CFPB cap (Oct 2025+)
  maxMonthlyFeeCount: number;    // More than 3 fee transactions/month is a red flag
  maxMonthlyFeeTotal: number;    // More than $100/month in fees
}

const DEFAULT_THRESHOLDS: FeeThresholds = {
  maxOverdraftFee: 35,
  maxMonthlyFeeCount: 3,
  maxMonthlyFeeTotal: 100,
};

function detectExcessiveFees(
  transactions: TransactionRow[],
  _accounts: PlaidAccount[],
  context: DetectorContext
): DetectedIssue[] {
  const issues: DetectedIssue[] = [];
  const lookbackDate = subDays(new Date(), context.lookbackDays);

  // Filter to fee transactions in lookback window
  const feeTransactions = transactions.filter(
    t => t.categoryPrimary === 'BANK_FEES' && new Date(t.date) >= lookbackDate
  );

  // Group by month
  const byMonth = groupByMonth(feeTransactions);

  for (const [month, fees] of Object.entries(byMonth)) {
    const totalFees = fees.reduce((sum, t) => sum + Math.abs(t.amount), 0);

    if (totalFees > DEFAULT_THRESHOLDS.maxMonthlyFeeTotal) {
      issues.push({
        type: 'excessive_fee',
        severity: 'high',
        title: `$${totalFees.toFixed(0)} in bank fees in ${month}`,
        description: `You were charged ${fees.length} fees totaling $${totalFees.toFixed(2)} this month. The average American pays far less.`,
        evidence: fees.map(t => ({ transactionId: t.id, amount: t.amount, date: t.date, name: t.name })),
        estimatedImpact: totalFees,
        institutionName: fees[0].institutionName ?? 'Unknown',
        detectedAt: new Date(),
      });
    }

    // Check individual overdraft fees
    const overdrafts = fees.filter(t => t.categoryDetailed === 'BANK_FEES_OVERDRAFT_FEES');
    for (const od of overdrafts) {
      if (Math.abs(od.amount) > DEFAULT_THRESHOLDS.maxOverdraftFee) {
        issues.push({
          type: 'excessive_fee',
          severity: 'medium',
          title: `Overdraft fee of $${Math.abs(od.amount).toFixed(2)}`,
          description: `This exceeds the industry average of $${DEFAULT_THRESHOLDS.maxOverdraftFee}. The CFPB has capped overdraft fees at $5 for large banks.`,
          evidence: [{ transactionId: od.id, amount: od.amount, date: od.date, name: od.name }],
          estimatedImpact: Math.abs(od.amount) - 5, // savings vs CFPB cap
          institutionName: od.institutionName ?? 'Unknown',
          detectedAt: new Date(),
        });
      }
    }
  }

  return issues;
}
```

### Suspicious Pattern Detection (DETECT-03)
```typescript
function detectSuspiciousPatterns(
  transactions: TransactionRow[],
  _accounts: PlaidAccount[],
  context: DetectorContext
): DetectedIssue[] {
  const issues: DetectedIssue[] = [];
  const lookbackDate = subDays(new Date(), context.lookbackDays);
  const recent = transactions.filter(t => new Date(t.date) >= lookbackDate);

  // Duplicate billing: same merchant + same amount within 3 days
  const seen = new Map<string, TransactionRow>();
  for (const t of recent) {
    const key = `${t.merchantName ?? t.name}|${t.amount}`;
    const prev = seen.get(key);
    if (prev && Math.abs(differenceInDays(new Date(t.date), new Date(prev.date))) <= 3) {
      issues.push({
        type: 'suspicious_pattern',
        severity: 'medium',
        title: `Possible duplicate charge: ${t.merchantName ?? t.name}`,
        description: `Two charges of $${Math.abs(t.amount).toFixed(2)} from ${t.merchantName ?? t.name} within 3 days.`,
        evidence: [
          { transactionId: prev.id, amount: prev.amount, date: prev.date, name: prev.name },
          { transactionId: t.id, amount: t.amount, date: t.date, name: t.name },
        ],
        estimatedImpact: Math.abs(t.amount),
        institutionName: t.institutionName ?? 'Unknown',
        detectedAt: new Date(),
      });
    }
    seen.set(key, t);
  }

  return issues;
}
```

### Detected Issues DB Schema
```typescript
// New table in src/shared/db/schema/detection.ts
export const detectedIssues = pgTable("detected_issues", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // 'excessive_fee' | 'unfavorable_rate' | 'suspicious_pattern' | 'compliance_flag'
  severity: text("severity").notNull(), // 'high' | 'medium' | 'low'
  status: text("status").default("new").notNull(), // 'new' | 'viewed' | 'dismissed' | 'actioned'
  title: text("title").notNull(),
  description: text("description").notNull(),
  evidence: jsonb("evidence").notNull(), // TransactionEvidence[]
  estimatedImpact: real("estimated_impact"), // dollars
  regulation: text("regulation"), // 'TILA' | 'FCRA' | 'FDCPA' | null
  institutionName: text("institution_name"),
  fingerprint: text("fingerprint").unique(), // dedupe key: hash of type+evidence IDs
  detectedAt: timestamp("detected_at", { mode: "date" }).defaultNow(),
  viewedAt: timestamp("viewed_at", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow(),
}, (table) => [
  index("detected_issues_user_idx").on(table.userId),
  index("detected_issues_status_idx").on(table.status),
  index("detected_issues_severity_idx").on(table.severity),
]);
```

### Company Report Card Data Shape
```typescript
interface CompanyReportCard {
  companyName: string;
  totalComplaints: number;
  timelyResponseRate: number | null;
  disputeRate: number | null;
  responseBreakdown: {
    closedWithExplanation: number;
    closedWithMonetaryRelief: number;
    closedWithNonMonetaryRelief: number;
    closedWithoutRelief: number;
    inProgress: number;
  };
  topProducts: Array<{ name: string; count: number }>;
  topIssues: Array<{ name: string; count: number }>;
  industryComparison: {
    complaintVolumePercentile: number;
    timelyResponseVsAvg: number; // positive = better than avg
    disputeRateVsAvg: number;   // positive = worse than avg
  };
  dataAsOf: Date;
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Generic transaction categories | Plaid PFC v2 with 6 BANK_FEES subcategories | Dec 2025 | 20% higher accuracy on detailed categories; explicit overdraft/NSF/ATM/foreign/interest fee classification |
| $35 avg overdraft fee | CFPB $5 cap for large banks | Oct 2025 | New baseline for "excessive" -- banks > $10B assets must charge <= $5 |
| 24%+ avg credit card APR | ~21-23% avg APR (post Fed cuts) | Q4 2025 | Fed rate cuts lowered average; relevant for DETECT-02 rate comparison |
| No company complaint data | Existing `companyStats` table with top-50 companies | Phase 1 | Foundation already built; Phase 4 extends with on-demand lookup + UI |

## Open Questions

1. **Plaid Liabilities Product for DETECT-02**
   - What we know: Liabilities API provides actual APR, min payment, balance subject to APR. Currently not enabled (only Transactions product).
   - What's unclear: Whether adding Liabilities to the Plaid Link product list is a simple config change or requires re-linking existing accounts.
   - Recommendation: For v1, estimate interest costs from `BANK_FEES_INTEREST_CHARGE` transactions. Liabilities can be added in v2 for precise APR data. This avoids scope creep and re-link complexity.

2. **Institution Name Mapping Coverage**
   - What we know: CFPB uses legal entity names, Plaid uses consumer-facing names. `suggestCompany()` handles fuzzy search.
   - What's unclear: How many of the top 50 banks need manual mapping vs. work with `suggestCompany()` alone.
   - Recommendation: Build a hardcoded mapping for top 20 institutions (Chase -> JPMORGAN CHASE & CO., etc.) and fall back to `suggestCompany()` for others.

3. **Detection Frequency and Performance**
   - What we know: Users may have hundreds/thousands of transactions. Detection runs per-user.
   - What's unclear: Whether scanning 1000+ transactions in a serverless function stays within Vercel timeout limits.
   - Recommendation: Limit detection lookback to 90 days. Index `detected_issues` by `fingerprint` to avoid re-detecting same issues. Run detection async (not blocking the webhook response).

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 4.1.0 |
| Config file | `finally/vitest.config.ts` |
| Quick run command | `cd finally && npx vitest run --reporter=verbose` |
| Full suite command | `cd finally && npx vitest run --reporter=verbose` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| DETECT-01 | Fee detector flags excessive fees from transaction data | unit | `cd finally && npx vitest run tests/detection/fee-detector.test.ts -x` | No - Wave 0 |
| DETECT-02 | Rate detector flags unfavorable interest charges | unit | `cd finally && npx vitest run tests/detection/rate-detector.test.ts -x` | No - Wave 0 |
| DETECT-03 | Suspicious pattern detector finds duplicates/unauthorized | unit | `cd finally && npx vitest run tests/detection/suspicious-detector.test.ts -x` | No - Wave 0 |
| DETECT-04 | Compliance detector flags regulation-related patterns | unit | `cd finally && npx vitest run tests/detection/compliance-detector.test.ts -x` | No - Wave 0 |
| DETECT-05 | Issues API returns detected issues for user | unit | `cd finally && npx vitest run tests/detection/detection-queries.test.ts -x` | No - Wave 0 |
| DETECT-06 | Issues dashboard renders prioritized list | unit | `cd finally && npx vitest run tests/detection/issues-dashboard.test.tsx -x` | No - Wave 0 |
| COMPANY-01 | Company lookup returns report card data | unit | `cd finally && npx vitest run tests/company-intel/report-card.test.ts -x` | No - Wave 0 |
| COMPANY-02 | Report card includes all required metrics | unit | `cd finally && npx vitest run tests/company-intel/report-card.test.ts -x` | No - Wave 0 |
| COMPANY-03 | Industry comparison computed correctly | unit | `cd finally && npx vitest run tests/company-intel/industry-averages.test.ts -x` | No - Wave 0 |
| COMPANY-04 | Connected institutions auto-scored | unit | `cd finally && npx vitest run tests/company-intel/institution-scorer.test.ts -x` | No - Wave 0 |

### Sampling Rate
- **Per task commit:** `cd finally && npx vitest run --reporter=verbose`
- **Per wave merge:** `cd finally && npx vitest run --reporter=verbose`
- **Phase gate:** Full suite green before `/gsd:verify-work`

### Wave 0 Gaps
- [ ] `tests/detection/fee-detector.test.ts` -- covers DETECT-01
- [ ] `tests/detection/rate-detector.test.ts` -- covers DETECT-02
- [ ] `tests/detection/suspicious-detector.test.ts` -- covers DETECT-03
- [ ] `tests/detection/compliance-detector.test.ts` -- covers DETECT-04
- [ ] `tests/detection/detection-queries.test.ts` -- covers DETECT-05
- [ ] `tests/detection/issues-dashboard.test.tsx` -- covers DETECT-06
- [ ] `tests/company-intel/report-card.test.ts` -- covers COMPANY-01, COMPANY-02
- [ ] `tests/company-intel/industry-averages.test.ts` -- covers COMPANY-03
- [ ] `tests/company-intel/institution-scorer.test.ts` -- covers COMPANY-04

## Sources

### Primary (HIGH confidence)
- CFPB Consumer Complaint Database API fields: https://cfpb.github.io/api/ccdb/fields.html
- Plaid Personal Finance Category taxonomy CSV: https://plaid.com/documents/transactions-personal-finance-category-taxonomy.csv
- Existing codebase: `src/shared/lib/cfpb-client.ts`, `src/shared/db/schema/cfpb.ts`, `src/shared/db/schema/plaid.ts`
- Existing data pipeline: `src/features/data-pipeline/sources/complaints.ts` (companyStats ingestion)

### Secondary (MEDIUM confidence)
- CFPB overdraft fee rule (Oct 2025): https://www.consumerfinance.gov/about-us/newsroom/cfpb-closes-overdraft-loophole-to-save-americans-billions-in-fees/
- Average credit card APR (Q4 2025): https://fred.stlouisfed.org/series/TERMCBCCALLNS
- Plaid PFC v2 migration guide: https://plaid.com/docs/transactions/pfc-migration/
- Plaid Liabilities API: https://plaid.com/docs/api/products/liabilities/

### Tertiary (LOW confidence)
- Specific company_response value enumeration (inferred from CFPB annual reports, not directly from API docs)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - no new dependencies, all existing project libraries
- Architecture: HIGH - pure-function detectors are well-understood pattern; CFPB API integration already exists
- Pitfalls: HIGH - institution name mismatch, false positives, and compliance framing are well-documented challenges in financial compliance software
- Detection rules: MEDIUM - fee thresholds based on current regulatory data but regulations may shift; APR estimation without Liabilities product is inherently approximate

**Research date:** 2026-03-16
**Valid until:** 2026-04-16 (30 days -- stable domain, thresholds may need quarterly update)
