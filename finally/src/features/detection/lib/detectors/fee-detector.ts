import { format, parseISO, subDays, isAfter } from "date-fns";
import type { TransactionRow } from "@/features/accounts/lib/plaid-transactions";
import type {
  DetectedIssue,
  DetectorContext,
  AccountInfo,
  TransactionEvidence,
  Detector,
} from "../types";

/**
 * Detect excessive bank fees: monthly totals > threshold,
 * individual overdraft fees > cap, and frequent fee months.
 */
export const detectExcessiveFees: Detector = (
  transactions: TransactionRow[],
  _accounts: AccountInfo[],
  context: DetectorContext
): DetectedIssue[] => {
  const issues: DetectedIssue[] = [];
  const cutoff = subDays(new Date(), context.lookbackDays);
  const { maxMonthlyFeeTotal, avgOverdraftFee, maxMonthlyFeeCount } =
    context.industryAverages;

  // Filter to BANK_FEES within lookback window
  const feeTxs = transactions.filter(
    (t) =>
      t.categoryPrimary === "BANK_FEES" &&
      isAfter(parseISO(t.date), cutoff)
  );

  if (feeTxs.length === 0) return issues;

  // Group by month
  const byMonth = new Map<string, TransactionRow[]>();
  for (const tx of feeTxs) {
    const month = format(parseISO(tx.date), "yyyy-MM");
    if (!byMonth.has(month)) byMonth.set(month, []);
    byMonth.get(month)!.push(tx);
  }

  for (const [month, monthTxs] of byMonth) {
    const total = monthTxs.reduce((sum, t) => sum + t.amount, 0);

    // Check monthly total > threshold
    if (total > maxMonthlyFeeTotal) {
      issues.push({
        type: "excessive_fee",
        severity: "high",
        title: `Excessive monthly bank fees in ${month}`,
        description: `You were charged $${total.toFixed(2)} in bank fees during ${month}, which exceeds the typical monthly threshold of $${maxMonthlyFeeTotal}. These fees add up quickly and may be worth discussing with your bank.`,
        evidence: monthTxs.map(toEvidence),
        estimatedImpact: total,
        institutionName: monthTxs[0].institutionName,
        detectedAt: new Date(),
      });
    }

    // Check individual overdraft fees > average
    for (const tx of monthTxs) {
      if (tx.amount > avgOverdraftFee) {
        issues.push({
          type: "excessive_fee",
          severity: "medium",
          title: `High overdraft fee detected`,
          description: `An overdraft fee of $${tx.amount.toFixed(2)} on ${tx.date} exceeds the industry average of $${avgOverdraftFee}. The CFPB has proposed capping overdraft fees at $${context.industryAverages.cfpbOverdraftCap}.`,
          evidence: [toEvidence(tx)],
          estimatedImpact: tx.amount - context.industryAverages.cfpbOverdraftCap,
          regulation: "CFPB Overdraft Rule",
          institutionName: tx.institutionName,
          detectedAt: new Date(),
        });
      }
    }

    // Check frequent fees (> maxMonthlyFeeCount in a month)
    if (monthTxs.length > maxMonthlyFeeCount) {
      issues.push({
        type: "excessive_fee",
        severity: "medium",
        title: `Frequent bank fees in ${month}`,
        description: `${monthTxs.length} fee transactions were charged in ${month}, exceeding the typical threshold of ${maxMonthlyFeeCount}. Frequent fees may indicate a pattern worth addressing with your bank.`,
        evidence: monthTxs.map(toEvidence),
        estimatedImpact: total,
        institutionName: monthTxs[0].institutionName,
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
    name: tx.name ?? "Bank Fee",
  };
}
