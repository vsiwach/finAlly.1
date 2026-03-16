import { parseISO, subDays, isAfter } from "date-fns";
import type { TransactionRow } from "@/features/accounts/lib/plaid-transactions";
import type {
  DetectedIssue,
  DetectorContext,
  AccountInfo,
  TransactionEvidence,
  Detector,
} from "../types";

const DEBT_KEYWORDS = ["COLLECTION", "DEBT", "RECOVERY"];

/**
 * Detect compliance-related flags: institutions with enforcement actions
 * and debt collection patterns (FDCPA).
 *
 * Uses educational framing -- never uses "violation", uses "potential concern".
 */
export const detectComplianceFlags: Detector = (
  transactions: TransactionRow[],
  _accounts: AccountInfo[],
  context: DetectorContext
): DetectedIssue[] => {
  const issues: DetectedIssue[] = [];
  const cutoff = subDays(new Date(), context.lookbackDays);

  // Filter to transactions within lookback window
  const recentTxs = transactions.filter((t) =>
    isAfter(parseISO(t.date), cutoff)
  );

  if (recentTxs.length === 0) return issues;

  // --- Enforcement entity check ---
  const enforcementSet = new Set(
    context.enforcementEntities.map((e) => e.toLowerCase())
  );

  if (enforcementSet.size > 0) {
    const flaggedInstitutions = new Set<string>();

    for (const tx of recentTxs) {
      const inst = tx.institutionName;
      if (!inst) continue;
      if (
        enforcementSet.has(inst.toLowerCase()) &&
        !flaggedInstitutions.has(inst)
      ) {
        flaggedInstitutions.add(inst);

        const instTxs = recentTxs.filter(
          (t) => t.institutionName === inst
        );

        issues.push({
          type: "compliance_flag",
          severity: "low",
          title: `Potential concern: ${inst} enforcement history`,
          description: `${inst} appears in CFPB enforcement records. This is a potential concern worth reviewing -- it does not necessarily affect your accounts, but you may want to stay informed about any actions taken against this institution.`,
          evidence: instTxs.slice(0, 5).map(toEvidence),
          estimatedImpact: null,
          institutionName: inst,
          detectedAt: new Date(),
        });
      }
    }
  }

  // --- Debt collection pattern detection (FDCPA) ---
  // Look for multiple small debits from same source with debt-related names
  const debtTxs = recentTxs.filter((tx) => {
    const name = (tx.name ?? "").toUpperCase();
    const category = (tx.categoryPrimary ?? "").toUpperCase();
    const isDebtCategory = category.includes("LOAN_PAYMENTS");
    const isDebtName = DEBT_KEYWORDS.some((kw) => name.includes(kw));
    return isDebtCategory || isDebtName;
  });

  // Group by source name
  const bySource = new Map<string, TransactionRow[]>();
  for (const tx of debtTxs) {
    const source = (tx.name ?? "Unknown").toUpperCase();
    if (!bySource.has(source)) bySource.set(source, []);
    bySource.get(source)!.push(tx);
  }

  for (const [source, sourceTxs] of bySource) {
    if (sourceTxs.length >= 3) {
      issues.push({
        type: "compliance_flag",
        severity: "low",
        title: `Debt collection pattern detected`,
        description: `${sourceTxs.length} repeated small debits from "${source}" were found. This pattern is a potential concern worth reviewing under the Fair Debt Collection Practices Act (FDCPA). You have rights regarding how debt collectors can contact you and collect payments.`,
        evidence: sourceTxs.map(toEvidence),
        estimatedImpact: sourceTxs.reduce((sum, t) => sum + t.amount, 0),
        regulation: "FDCPA",
        institutionName: sourceTxs[0].institutionName,
        detectedAt: new Date(),
      });
    }
  }

  return issues;
};

function toEvidence(tx: TransactionRow): TransactionEvidence {
  return {
    transactionId: tx.id,
    amount: tx.amount,
    date: tx.date,
    name: tx.name ?? "Unknown",
  };
}
