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
 * Detect unfavorable interest rates by estimating effective interest
 * cost from monthly interest charges relative to credit account balances.
 */
export const detectUnfavorableRates: Detector = (
  transactions: TransactionRow[],
  accounts: AccountInfo[],
  context: DetectorContext
): DetectedIssue[] => {
  const issues: DetectedIssue[] = [];
  const cutoff = subDays(new Date(), context.lookbackDays);
  const { avgCreditCardApr } = context.industryAverages;

  // Filter to interest charge transactions within lookback
  const interestTxs = transactions.filter(
    (t) =>
      t.categoryDetailed === "BANK_FEES_INTEREST_CHARGE" &&
      isAfter(parseISO(t.date), cutoff)
  );

  if (interestTxs.length === 0) return issues;

  // Get credit account balances for estimation
  const creditAccounts = accounts.filter((a) => a.type === "credit");
  if (creditAccounts.length === 0) return issues;

  const totalCreditBalance = creditAccounts.reduce(
    (sum, a) => sum + Math.abs(a.currentBalance ?? 0),
    0
  );

  if (totalCreditBalance === 0) return issues;

  // Group interest charges by month
  const byMonth = new Map<string, TransactionRow[]>();
  for (const tx of interestTxs) {
    const month = format(parseISO(tx.date), "yyyy-MM");
    if (!byMonth.has(month)) byMonth.set(month, []);
    byMonth.get(month)!.push(tx);
  }

  for (const [month, monthTxs] of byMonth) {
    const monthlyInterest = monthTxs.reduce((sum, t) => sum + t.amount, 0);

    // Estimate annualized rate: (monthly interest / balance) * 12 * 100
    const estimatedAnnualRate =
      (monthlyInterest / totalCreditBalance) * 12 * 100;

    if (estimatedAnnualRate > avgCreditCardApr) {
      issues.push({
        type: "unfavorable_rate",
        severity: "medium",
        title: `High estimated effective interest cost in ${month}`,
        description: `Your estimated effective interest cost is approximately ${estimatedAnnualRate.toFixed(1)}% annualized, based on $${monthlyInterest.toFixed(2)} in interest charges against a $${totalCreditBalance.toFixed(2)} balance. This exceeds the market average of ${avgCreditCardApr}%. Note: this is an estimated effective interest cost based on visible charges, not your contractual APR.`,
        evidence: monthTxs.map(toEvidence),
        estimatedImpact:
          ((estimatedAnnualRate - avgCreditCardApr) / 100) *
          totalCreditBalance,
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
    name: tx.name ?? "Interest Charge",
  };
}
