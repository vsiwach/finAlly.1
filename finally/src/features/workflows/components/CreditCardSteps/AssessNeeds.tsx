"use client";

import { useEffect, useState } from "react";
import { CreditCard } from "lucide-react";
import type { StepComponentProps } from "../../lib/types";

interface CreditAccount {
  id: string;
  name: string;
  officialName: string | null;
  currentBalance: number | null;
  creditLimit: number | null;
  institutionName: string | null;
}

const PRIORITY_OPTIONS = [
  { id: "low_apr", label: "Low APR", description: "Save on interest charges" },
  { id: "no_annual_fee", label: "No Annual Fee", description: "Avoid yearly costs" },
  { id: "rewards", label: "Rewards / Cashback", description: "Earn on spending" },
  { id: "balance_transfer", label: "Balance Transfer", description: "Move existing debt" },
  { id: "building_credit", label: "Building Credit", description: "Establish or rebuild credit" },
];

export function AssessNeeds({
  stepData,
  onStepDataChange,
  isReadOnly,
}: StepComponentProps) {
  const [accounts, setAccounts] = useState<CreditAccount[]>([]);
  const [loading, setLoading] = useState(true);

  const priorities = (stepData.priorities as string[]) ?? [];
  const currentCards = (stepData.currentCards as CreditAccount[]) ?? [];

  useEffect(() => {
    async function fetchAccounts() {
      try {
        const res = await fetch("/api/plaid/accounts?type=credit");
        if (res.ok) {
          const data = await res.json();
          const creditAccounts = (data.accounts ?? data ?? []).filter(
            (a: CreditAccount) => a.creditLimit != null || a.name
          );
          setAccounts(creditAccounts);
          // Auto-populate currentCards if not already set
          if (creditAccounts.length > 0 && currentCards.length === 0) {
            onStepDataChange({
              ...stepData,
              currentCards: creditAccounts,
            });
          }
        }
      } catch {
        // No Plaid data available
      } finally {
        setLoading(false);
      }
    }
    fetchAccounts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleTogglePriority(priorityId: string) {
    const current = [...priorities];
    const idx = current.indexOf(priorityId);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push(priorityId);
    }
    onStepDataChange({
      ...stepData,
      priorities: current,
      currentCards: accounts.length > 0 ? accounts : currentCards,
    });
  }

  return (
    <div className="space-y-5">
      {/* Current cards summary */}
      {loading ? (
        <div className="h-16 animate-pulse rounded-lg bg-muted" />
      ) : accounts.length > 0 ? (
        <div className="rounded-lg border bg-muted/30 p-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <CreditCard className="h-4 w-4 text-muted-foreground" />
            Your Current Credit Cards
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            You currently have {accounts.length} credit card
            {accounts.length !== 1 ? "s" : ""} with{" "}
            {[...new Set(accounts.map((a) => a.institutionName).filter(Boolean))].join(", ")}
          </p>
          <div className="mt-3 space-y-2">
            {accounts.map((acct) => (
              <div
                key={acct.id}
                className="flex items-center justify-between rounded-md border bg-background px-3 py-2 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {acct.officialName ?? acct.name}
                  </p>
                  {acct.institutionName && (
                    <p className="text-xs text-muted-foreground">
                      {acct.institutionName}
                    </p>
                  )}
                </div>
                <div className="text-right text-xs">
                  {acct.currentBalance != null && (
                    <p>Balance: ${Math.abs(acct.currentBalance).toFixed(2)}</p>
                  )}
                  {acct.creditLimit != null && (
                    <p className="text-muted-foreground">
                      Limit: ${acct.creditLimit.toFixed(2)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
          <p>No connected credit card accounts found.</p>
          <p className="mt-1 text-xs">
            Connect your accounts to see your current cards and get better
            recommendations.
          </p>
        </div>
      )}

      {/* Priority selection */}
      <div>
        <p className="text-sm font-medium">What matters most to you?</p>
        <p className="mb-3 text-xs text-muted-foreground">
          Select all that apply. This helps us find cards that match your needs.
        </p>
        <div className="space-y-2">
          {PRIORITY_OPTIONS.map((option) => (
            <label
              key={option.id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${
                priorities.includes(option.id)
                  ? "border-primary bg-primary/5"
                  : "hover:bg-muted/50"
              } ${isReadOnly ? "cursor-not-allowed opacity-60" : ""}`}
            >
              <input
                type="checkbox"
                checked={priorities.includes(option.id)}
                onChange={() => handleTogglePriority(option.id)}
                disabled={isReadOnly}
                className="h-4 w-4 rounded border-gray-300"
              />
              <div>
                <p className="text-sm font-medium">{option.label}</p>
                <p className="text-xs text-muted-foreground">
                  {option.description}
                </p>
              </div>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
