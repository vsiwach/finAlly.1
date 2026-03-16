import { describe, it, expect } from "vitest";
import { detectExcessiveFees } from "@/features/detection/lib/detectors/fee-detector";
import type { DetectorContext, AccountInfo } from "@/features/detection/lib/types";
import { DEFAULT_CONTEXT } from "@/features/detection/lib/types";
import type { TransactionRow } from "@/features/accounts/lib/plaid-transactions";

function makeTx(overrides: Partial<TransactionRow> = {}): TransactionRow {
  return {
    id: "tx-" + Math.random().toString(36).slice(2, 8),
    amount: 0,
    date: "2026-02-15",
    name: "Bank Fee",
    merchantName: null,
    categoryPrimary: "BANK_FEES",
    categoryDetailed: "BANK_FEES_OVERDRAFT",
    pending: 0,
    paymentChannel: "other",
    authorizedDate: null,
    logoUrl: null,
    accountName: "Checking",
    institutionName: "Big Bank",
    ...overrides,
  };
}

const accounts: AccountInfo[] = [
  {
    id: "acc-1",
    name: "Checking",
    type: "depository",
    subtype: "checking",
    currentBalance: 500,
    availableBalance: 400,
    creditLimit: null,
    mask: "1234",
    institutionName: "Big Bank",
  },
];

describe("detectExcessiveFees", () => {
  it("flags months with total bank fees > $100", () => {
    const txs = [
      makeTx({ id: "tx1", amount: 40, date: "2026-02-01" }),
      makeTx({ id: "tx2", amount: 35, date: "2026-02-10" }),
      makeTx({ id: "tx3", amount: 30, date: "2026-02-20" }),
    ]; // total = 105 > 100

    const issues = detectExcessiveFees(txs, accounts, DEFAULT_CONTEXT);
    const monthlyIssue = issues.find(
      (i) => i.title.includes("monthly") || i.description.includes("monthly")
    );
    expect(monthlyIssue).toBeDefined();
    expect(monthlyIssue!.severity).toBe("high");
    expect(monthlyIssue!.estimatedImpact).toBeGreaterThan(0);
  });

  it("flags individual overdraft fees > $35", () => {
    const txs = [makeTx({ id: "tx1", amount: 38, date: "2026-02-15" })];
    const issues = detectExcessiveFees(txs, accounts, DEFAULT_CONTEXT);
    const overdraft = issues.find(
      (i) => i.description.includes("overdraft") || i.title.toLowerCase().includes("overdraft")
    );
    expect(overdraft).toBeDefined();
    expect(overdraft!.severity).toBe("medium");
  });

  it("flags months with more than 3 fee transactions", () => {
    const txs = [
      makeTx({ id: "tx1", amount: 10, date: "2026-02-01" }),
      makeTx({ id: "tx2", amount: 10, date: "2026-02-05" }),
      makeTx({ id: "tx3", amount: 10, date: "2026-02-10" }),
      makeTx({ id: "tx4", amount: 10, date: "2026-02-15" }),
    ]; // 4 fees in one month, total = 40 < 100

    const issues = detectExcessiveFees(txs, accounts, DEFAULT_CONTEXT);
    const freqIssue = issues.find(
      (i) => i.description.includes("4") || i.title.includes("frequent")
    );
    expect(freqIssue).toBeDefined();
  });

  it("only considers transactions within lookback window", () => {
    const txs = [
      makeTx({ id: "tx1", amount: 200, date: "2025-01-01" }), // way outside 90 days
    ];
    const issues = detectExcessiveFees(txs, accounts, DEFAULT_CONTEXT);
    expect(issues).toHaveLength(0);
  });

  it("ignores non-BANK_FEES transactions", () => {
    const txs = [
      makeTx({
        id: "tx1",
        amount: 200,
        date: "2026-02-15",
        categoryPrimary: "FOOD_AND_DRINK",
      }),
    ];
    const issues = detectExcessiveFees(txs, accounts, DEFAULT_CONTEXT);
    expect(issues).toHaveLength(0);
  });

  it("returns type excessive_fee on all issues", () => {
    const txs = [
      makeTx({ id: "tx1", amount: 40, date: "2026-02-01" }),
      makeTx({ id: "tx2", amount: 35, date: "2026-02-10" }),
      makeTx({ id: "tx3", amount: 30, date: "2026-02-20" }),
    ];
    const issues = detectExcessiveFees(txs, accounts, DEFAULT_CONTEXT);
    for (const issue of issues) {
      expect(issue.type).toBe("excessive_fee");
    }
  });
});
