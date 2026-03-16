import type { TransactionRow } from "@/features/accounts/lib/plaid-transactions";

export type IssueType =
  | "excessive_fee"
  | "unfavorable_rate"
  | "suspicious_pattern"
  | "compliance_flag";

export type Severity = "high" | "medium" | "low";

export type IssueStatus = "new" | "viewed" | "dismissed" | "resolved";

export interface TransactionEvidence {
  transactionId: string;
  amount: number;
  date: string;
  name: string;
}

export interface DetectedIssue {
  type: IssueType;
  severity: Severity;
  title: string;
  description: string;
  evidence: TransactionEvidence[];
  estimatedImpact: number | null;
  regulation?: string;
  institutionName: string | null;
  detectedAt: Date;
}

export interface AccountInfo {
  id: string;
  name: string;
  type: string;
  subtype: string | null;
  currentBalance: number | null;
  availableBalance: number | null;
  creditLimit: number | null;
  mask: string | null;
  institutionName: string | null;
}

export interface DetectorContext {
  industryAverages: {
    avgOverdraftFee: number;
    cfpbOverdraftCap: number;
    avgCreditCardApr: number;
    maxMonthlyFeeCount: number;
    maxMonthlyFeeTotal: number;
  };
  enforcementEntities: string[];
  lookbackDays: number;
}

export type Detector = (
  transactions: TransactionRow[],
  accounts: AccountInfo[],
  context: DetectorContext
) => DetectedIssue[];

export const DEFAULT_CONTEXT: DetectorContext = {
  industryAverages: {
    avgOverdraftFee: 35,
    cfpbOverdraftCap: 5,
    avgCreditCardApr: 23,
    maxMonthlyFeeCount: 3,
    maxMonthlyFeeTotal: 100,
  },
  enforcementEntities: [],
  lookbackDays: 90,
};
