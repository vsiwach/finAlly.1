import { parseISO, subDays, isAfter, differenceInDays } from "date-fns";
import type { TransactionRow } from "@/features/accounts/lib/plaid-transactions";
import type {
  DetectedIssue,
  DetectorContext,
  AccountInfo,
  TransactionEvidence,
  Detector,
} from "../types";

/**
 * Detect suspicious patterns: duplicate charges (same merchant + amount
 * within 3 days) and unusually large transactions (> 3x merchant average).
 */
export const detectSuspiciousPatterns: Detector = (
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

  // --- Duplicate detection ---
  // Group by merchant|amount key
  const seen = new Set<string>();
  const dupeMap = new Map<string, TransactionRow[]>();

  for (const tx of recentTxs) {
    if (!tx.merchantName) continue;
    const key = `${tx.merchantName}|${tx.amount}`;
    if (!dupeMap.has(key)) dupeMap.set(key, []);
    dupeMap.get(key)!.push(tx);
  }

  for (const [_key, txGroup] of dupeMap) {
    if (txGroup.length < 2) continue;

    // Sort by date to check consecutive pairs
    const sorted = txGroup.sort(
      (a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime()
    );

    for (let i = 0; i < sorted.length - 1; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      const daysDiff = Math.abs(
        differenceInDays(parseISO(a.date), parseISO(b.date))
      );
      const pairKey = `${a.id}|${b.id}`;

      if (daysDiff <= 3 && !seen.has(pairKey)) {
        seen.add(pairKey);
        issues.push({
          type: "suspicious_pattern",
          severity: "medium",
          title: `Potential duplicate charge at ${a.merchantName}`,
          description: `Two charges of $${a.amount.toFixed(2)} at ${a.merchantName} within ${daysDiff} day(s) (${a.date} and ${b.date}). This may be a duplicate charge worth reviewing.`,
          evidence: [toEvidence(a), toEvidence(b)],
          estimatedImpact: a.amount,
          institutionName: a.institutionName,
          detectedAt: new Date(),
        });
      }
    }
  }

  // --- Unusually large transaction detection ---
  // Group by merchant and compute averages
  const merchantTxs = new Map<string, TransactionRow[]>();
  for (const tx of recentTxs) {
    if (!tx.merchantName) continue;
    if (!merchantTxs.has(tx.merchantName)) merchantTxs.set(tx.merchantName, []);
    merchantTxs.get(tx.merchantName)!.push(tx);
  }

  for (const [merchant, txGroup] of merchantTxs) {
    if (txGroup.length < 3) continue; // Need enough history for average

    for (const tx of txGroup) {
      // Compute average excluding this transaction to avoid outlier bias
      const others = txGroup.filter((t) => t.id !== tx.id);
      if (others.length === 0) continue;
      const avg =
        others.reduce((s, t) => s + t.amount, 0) / others.length;

      if (tx.amount > avg * 3) {
        issues.push({
          type: "suspicious_pattern",
          severity: "medium",
          title: `Unusually large charge at ${merchant}`,
          description: `A charge of $${tx.amount.toFixed(2)} at ${merchant} on ${tx.date} is more than 3x your average spending of $${avg.toFixed(2)} at this merchant. This unusual amount may be worth verifying.`,
          evidence: [toEvidence(tx)],
          estimatedImpact: tx.amount - avg,
          institutionName: tx.institutionName,
          detectedAt: new Date(),
        });
      }
    }
  }

  return issues;
};

function toEvidence(tx: TransactionRow): TransactionEvidence {
  return {
    transactionId: tx.id,
    amount: tx.amount,
    date: tx.date,
    name: tx.name ?? tx.merchantName ?? "Unknown",
  };
}
