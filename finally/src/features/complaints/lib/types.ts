import type { IssueType } from "@/features/detection/lib/types";

export type ComplaintStatus =
  | "drafting"
  | "ready"
  | "submitted"
  | "company_responded"
  | "escalated"
  | "resolved";

export interface StatusHistoryEntry {
  status: ComplaintStatus;
  date: string;
  note?: string;
}

/**
 * Maps detected issue types to CFPB product categories.
 * These match the CFPB complaint form product dropdown.
 */
export const ISSUE_TO_CFPB_PRODUCT: Record<IssueType, string> = {
  excessive_fee: "Checking or savings account",
  unfavorable_rate: "Credit card",
  suspicious_pattern: "Checking or savings account",
  compliance_flag:
    "Credit reporting or other personal consumer reports",
};

export const CFPB_PRODUCTS = [
  "Checking or savings account",
  "Credit card",
  "Credit reporting or other personal consumer reports",
  "Debt collection",
  "Money transfer or service",
  "Mortgage",
  "Payday loan",
  "Student loan",
  "Vehicle loan or lease",
] as const;
