"use client";

import { useEffect, useState } from "react";
import type { StepComponentProps } from "../../lib/types";

const CREDIT_RANGES = [
  { value: "excellent", label: "Excellent (750+)" },
  { value: "good", label: "Good (700-749)" },
  { value: "fair", label: "Fair (650-699)" },
  { value: "below", label: "Below 650" },
];

const INCOME_RANGES = [
  { value: "under_25k", label: "Under $25,000" },
  { value: "25k_50k", label: "$25,000 - $50,000" },
  { value: "50k_75k", label: "$50,000 - $75,000" },
  { value: "75k_100k", label: "$75,000 - $100,000" },
  { value: "over_100k", label: "Over $100,000" },
];

export function SetPreferences({
  stepData,
  onStepDataChange,
  isReadOnly,
}: StepComponentProps) {
  const [spendEstimate, setSpendEstimate] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const monthlySpend = (stepData.monthlySpend as string) ?? "";
  const creditRange = (stepData.creditRange as string) ?? "";
  const incomeRange = (stepData.incomeRange as string) ?? "";
  const specificNeeds = (stepData.specificNeeds as string) ?? "";

  // Fetch estimated monthly spend from Plaid
  useEffect(() => {
    async function fetchSpending() {
      try {
        const res = await fetch("/api/plaid/transactions?limit=1&summary=true");
        if (res.ok) {
          const data = await res.json();
          if (data.monthlyAvgSpend) {
            setSpendEstimate(Math.round(data.monthlyAvgSpend));
          }
        }
      } catch {
        // No spending data available
      } finally {
        setLoading(false);
      }
    }
    fetchSpending();
  }, []);

  function handleChange(field: string, value: string) {
    onStepDataChange({
      ...stepData,
      [field]: value,
    });
  }

  return (
    <div className="space-y-5">
      {/* Monthly spending */}
      <div>
        <label className="text-sm font-medium">
          Estimated Monthly Spending
        </label>
        {!loading && spendEstimate != null && !monthlySpend && (
          <p className="mt-0.5 text-xs text-muted-foreground">
            Based on your connected accounts, your average monthly spend is
            approximately ${spendEstimate.toLocaleString()}
          </p>
        )}
        <div className="relative mt-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
            $
          </span>
          <input
            type="number"
            value={monthlySpend}
            onChange={(e) => handleChange("monthlySpend", e.target.value)}
            disabled={isReadOnly}
            placeholder={
              spendEstimate != null ? String(spendEstimate) : "2000"
            }
            className="w-full rounded-md border bg-background py-2 pl-7 pr-3 text-sm disabled:opacity-60"
          />
        </div>
      </div>

      {/* Credit score range */}
      <div>
        <label className="text-sm font-medium">Credit Score Range</label>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Your credit score affects which cards you qualify for
        </p>
        <select
          value={creditRange}
          onChange={(e) => handleChange("creditRange", e.target.value)}
          disabled={isReadOnly}
          className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-60"
        >
          <option value="">Select your credit score range</option>
          {CREDIT_RANGES.map((range) => (
            <option key={range.value} value={range.value}>
              {range.label}
            </option>
          ))}
        </select>
      </div>

      {/* Annual income range */}
      <div>
        <label className="text-sm font-medium">Annual Income Range</label>
        <select
          value={incomeRange}
          onChange={(e) => handleChange("incomeRange", e.target.value)}
          disabled={isReadOnly}
          className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-60"
        >
          <option value="">Select your income range</option>
          {INCOME_RANGES.map((range) => (
            <option key={range.value} value={range.value}>
              {range.label}
            </option>
          ))}
        </select>
      </div>

      {/* Specific needs */}
      <div>
        <label className="text-sm font-medium">
          Specific Needs{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <textarea
          value={specificNeeds}
          onChange={(e) => handleChange("specificNeeds", e.target.value)}
          disabled={isReadOnly}
          rows={2}
          placeholder="e.g., Need a card for travel, want to consolidate balances..."
          className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-60"
        />
      </div>
    </div>
  );
}
