import { describe, it, expect } from "vitest";
import { detectUnfavorableRates } from "@/features/detection/lib/detectors/rate-detector";
import type { DetectorContext, AccountInfo } from "@/features/detection/lib/types";
import { DEFAULT_CONTEXT } from "@/features/detection/lib/types";
import type { TransactionRow } from "@/features/accounts/lib/plaid-transactions";

function makeTx(overrides: Partial<TransactionRow> = {}): TransactionRow {
  return {
    id: "tx-" + Math.random().toString(36).slice(2, 8),
    amount: 0,
    date: "2026-02-15",
    name: "Interest Charge",
    merchantName: null,
    categoryPrimary: "BANK_FEES",
    categoryDetailed: "BANK_FEES_INTEREST_CHARGE",
    pending: 0,
    paymentChannel: "other",
    authorizedDate: null,
    logoUrl: null,
    accountName: "Credit Card",
    institutionName: "Big Bank",
    ...overrides,
  };
}

const creditAccounts: AccountInfo[] = [
  {
    id: "acc-1",
    name: "Credit Card",
    type: "credit",
    subtype: "credit card",
    currentBalance: 5000,
    availableBalance: null,
    creditLimit: 10000,
    mask: "5678",
    institutionName: "Big Bank",
  },
];

describe("detectUnfavorableRates", () => {
  it("flags when estimated effective rate exceeds market average (24%)", () => {
    // $5000 balance, $150/month interest => ~36% annualized
    const txs = [
      makeTx({ id: "tx1", amount: 150, date: "2026-02-15" }),
    ];

    const issues = detectUnfavorableRates(txs, creditAccounts, DEFAULT_CONTEXT);
    expect(issues.length).toBeGreaterThan(0);
    expect(issues[0].type).toBe("unfavorable_rate");
    expect(issues[0].severity).toBe("medium");
  });

  it("does not flag rates below market average", () => {
    // $5000 balance, $50/month interest => ~12% annualized
    const txs = [makeTx({ id: "tx1", amount: 50, date: "2026-02-15" })];

    const issues = detectUnfavorableRates(txs, creditAccounts, DEFAULT_CONTEXT);
    expect(issues).toHaveLength(0);
  });

  it("labels as estimated effective interest cost", () => {
    const txs = [makeTx({ id: "tx1", amount: 150, date: "2026-02-15" })];

    const issues = detectUnfavorableRates(txs, creditAccounts, DEFAULT_CONTEXT);
    expect(issues.length).toBeGreaterThan(0);
    const desc = issues[0].description.toLowerCase();
    expect(desc).toContain("estimated");
  });

  it("ignores non-interest-charge transactions", () => {
    const txs = [
      makeTx({
        id: "tx1",
        amount: 200,
        date: "2026-02-15",
        categoryDetailed: "BANK_FEES_ATM",
      }),
    ];
    const issues = detectUnfavorableRates(txs, creditAccounts, DEFAULT_CONTEXT);
    expect(issues).toHaveLength(0);
  });

  it("only considers transactions within lookback window", () => {
    const txs = [
      makeTx({ id: "tx1", amount: 300, date: "2025-01-01" }),
    ];
    const issues = detectUnfavorableRates(txs, creditAccounts, DEFAULT_CONTEXT);
    expect(issues).toHaveLength(0);
  });
});
