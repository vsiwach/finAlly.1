import { describe, it, expect } from "vitest";
import { detectComplianceFlags } from "@/features/detection/lib/detectors/compliance-detector";
import type { DetectorContext, AccountInfo } from "@/features/detection/lib/types";
import { DEFAULT_CONTEXT } from "@/features/detection/lib/types";
import type { TransactionRow } from "@/features/accounts/lib/plaid-transactions";

function makeTx(overrides: Partial<TransactionRow> = {}): TransactionRow {
  return {
    id: "tx-" + Math.random().toString(36).slice(2, 8),
    amount: 25,
    date: "2026-02-15",
    name: "Payment",
    merchantName: null,
    categoryPrimary: "TRANSFER_OUT",
    categoryDetailed: null,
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
    currentBalance: 2000,
    availableBalance: 1800,
    creditLimit: null,
    mask: "1234",
    institutionName: "Big Bank",
  },
];

describe("detectComplianceFlags", () => {
  it("flags institutions with enforcement actions", () => {
    const ctx: DetectorContext = {
      ...DEFAULT_CONTEXT,
      enforcementEntities: ["Shady Lender Inc"],
    };

    const txs = [
      makeTx({ id: "tx1", institutionName: "Shady Lender Inc", date: "2026-02-15" }),
    ];

    const issues = detectComplianceFlags(txs, accounts, ctx);
    expect(issues.length).toBeGreaterThan(0);
    expect(issues[0].type).toBe("compliance_flag");
    expect(issues[0].severity).toBe("low");
  });

  it("never uses the word 'violation'", () => {
    const ctx: DetectorContext = {
      ...DEFAULT_CONTEXT,
      enforcementEntities: ["Shady Lender Inc"],
    };

    const txs = [
      makeTx({ id: "tx1", institutionName: "Shady Lender Inc", date: "2026-02-15" }),
    ];

    const issues = detectComplianceFlags(txs, accounts, ctx);
    for (const issue of issues) {
      expect(issue.title.toLowerCase()).not.toContain("violation");
      expect(issue.description.toLowerCase()).not.toContain("violation");
    }
  });

  it("uses educational framing (pattern worth reviewing)", () => {
    const ctx: DetectorContext = {
      ...DEFAULT_CONTEXT,
      enforcementEntities: ["Bad Corp"],
    };

    const txs = [
      makeTx({ id: "tx1", institutionName: "Bad Corp", date: "2026-02-15" }),
    ];

    const issues = detectComplianceFlags(txs, accounts, ctx);
    expect(issues.length).toBeGreaterThan(0);
    const desc = issues[0].description.toLowerCase();
    expect(desc.includes("worth reviewing") || desc.includes("potential concern")).toBe(true);
  });

  it("flags debt collection patterns from same source", () => {
    const txs = [
      makeTx({ id: "tx1", name: "DEBT COLLECTION AGENCY", amount: 25, date: "2026-02-01", categoryPrimary: "LOAN_PAYMENTS" }),
      makeTx({ id: "tx2", name: "DEBT COLLECTION AGENCY", amount: 25, date: "2026-02-08", categoryPrimary: "LOAN_PAYMENTS" }),
      makeTx({ id: "tx3", name: "DEBT COLLECTION AGENCY", amount: 25, date: "2026-02-15", categoryPrimary: "LOAN_PAYMENTS" }),
    ];

    const issues = detectComplianceFlags(txs, accounts, DEFAULT_CONTEXT);
    const debtIssue = issues.find(
      (i) => i.description.toLowerCase().includes("debt") || i.title.toLowerCase().includes("collection")
    );
    expect(debtIssue).toBeDefined();
    expect(debtIssue!.regulation).toContain("FDCPA");
  });

  it("only considers transactions within lookback window", () => {
    const ctx: DetectorContext = {
      ...DEFAULT_CONTEXT,
      enforcementEntities: ["Old Corp"],
    };

    const txs = [
      makeTx({ id: "tx1", institutionName: "Old Corp", date: "2025-01-01" }),
    ];

    const issues = detectComplianceFlags(txs, accounts, ctx);
    expect(issues).toHaveLength(0);
  });
});
