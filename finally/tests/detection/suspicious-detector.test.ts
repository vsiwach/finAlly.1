import { describe, it, expect } from "vitest";
import { detectSuspiciousPatterns } from "@/features/detection/lib/detectors/suspicious-detector";
import type { AccountInfo } from "@/features/detection/lib/types";
import { DEFAULT_CONTEXT } from "@/features/detection/lib/types";
import type { TransactionRow } from "@/features/accounts/lib/plaid-transactions";

function makeTx(overrides: Partial<TransactionRow> = {}): TransactionRow {
  return {
    id: "tx-" + Math.random().toString(36).slice(2, 8),
    amount: 50,
    date: "2026-02-15",
    name: "Coffee Shop",
    merchantName: "Starbucks",
    categoryPrimary: "FOOD_AND_DRINK",
    categoryDetailed: "FOOD_AND_DRINK_COFFEE",
    pending: 0,
    paymentChannel: "in store",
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
    currentBalance: 2000,
    availableBalance: 1800,
    creditLimit: null,
    mask: "1234",
    institutionName: "Big Bank",
  },
];

describe("detectSuspiciousPatterns", () => {
  it("detects duplicate charges: same merchant + amount within 3 days", () => {
    const txs = [
      makeTx({ id: "tx1", merchantName: "Amazon", amount: 79.99, date: "2026-02-15" }),
      makeTx({ id: "tx2", merchantName: "Amazon", amount: 79.99, date: "2026-02-16" }),
    ];

    const issues = detectSuspiciousPatterns(txs, accounts, DEFAULT_CONTEXT);
    const dup = issues.find((i) => i.title.toLowerCase().includes("duplicate"));
    expect(dup).toBeDefined();
    expect(dup!.severity).toBe("medium");
    expect(dup!.evidence.length).toBe(2);
  });

  it("does not flag same merchant different amounts as duplicates", () => {
    const txs = [
      makeTx({ id: "tx1", merchantName: "Amazon", amount: 79.99, date: "2026-02-15" }),
      makeTx({ id: "tx2", merchantName: "Amazon", amount: 50.00, date: "2026-02-16" }),
    ];

    const issues = detectSuspiciousPatterns(txs, accounts, DEFAULT_CONTEXT);
    const dup = issues.find((i) => i.title.toLowerCase().includes("duplicate"));
    expect(dup).toBeUndefined();
  });

  it("does not flag same merchant+amount more than 3 days apart", () => {
    const txs = [
      makeTx({ id: "tx1", merchantName: "Netflix", amount: 15.99, date: "2026-02-01" }),
      makeTx({ id: "tx2", merchantName: "Netflix", amount: 15.99, date: "2026-02-10" }),
    ];

    const issues = detectSuspiciousPatterns(txs, accounts, DEFAULT_CONTEXT);
    const dup = issues.find((i) => i.title.toLowerCase().includes("duplicate"));
    expect(dup).toBeUndefined();
  });

  it("detects unusually large transactions (> 3x merchant average)", () => {
    const txs = [
      makeTx({ id: "tx1", merchantName: "Grocery Store", amount: 50, date: "2026-02-01" }),
      makeTx({ id: "tx2", merchantName: "Grocery Store", amount: 45, date: "2026-02-05" }),
      makeTx({ id: "tx3", merchantName: "Grocery Store", amount: 55, date: "2026-02-10" }),
      makeTx({ id: "tx4", merchantName: "Grocery Store", amount: 200, date: "2026-02-15" }),
    ]; // avg of first 3 = 50, 200 > 3*50

    const issues = detectSuspiciousPatterns(txs, accounts, DEFAULT_CONTEXT);
    const large = issues.find((i) => i.title.toLowerCase().includes("unusual"));
    expect(large).toBeDefined();
    expect(large!.type).toBe("suspicious_pattern");
  });

  it("only considers transactions within lookback window", () => {
    const txs = [
      makeTx({ id: "tx1", merchantName: "Amazon", amount: 79.99, date: "2025-01-01" }),
      makeTx({ id: "tx2", merchantName: "Amazon", amount: 79.99, date: "2025-01-02" }),
    ];

    const issues = detectSuspiciousPatterns(txs, accounts, DEFAULT_CONTEXT);
    expect(issues).toHaveLength(0);
  });
});
