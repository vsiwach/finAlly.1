"use client";

import { useEffect, useState } from "react";
import { Wallet, TrendingDown, Home } from "lucide-react";
import type { StepComponentProps } from "../../lib/types";

export function AssessReadiness({
  stepData,
  onStepDataChange,
  isReadOnly,
}: StepComponentProps) {
  const [loading, setLoading] = useState(true);

  const income = (stepData.income as string) ?? "";
  const savings = (stepData.savings as string) ?? "";
  const monthlyDebt = (stepData.monthlyDebt as string) ?? "";
  const homePrice = (stepData.homePrice as string) ?? "";
  const location = (stepData.location as string) ?? "";

  // Fetch Plaid data for pre-fill
  useEffect(() => {
    async function fetchFinancialData() {
      try {
        const res = await fetch("/api/plaid/accounts?summary=true");
        if (res.ok) {
          const data = await res.json();
          const prefill: Record<string, unknown> = { ...stepData };
          let changed = false;

          if (data.estimatedMonthlyIncome && !income) {
            prefill.income = String(data.estimatedMonthlyIncome * 12);
            changed = true;
          }
          if (data.totalSavings != null && !savings) {
            prefill.savings = String(Math.round(data.totalSavings));
            changed = true;
          }
          if (data.totalDebt != null && !monthlyDebt) {
            // Estimate monthly debt as ~3% of total debt balances
            prefill.monthlyDebt = String(Math.round(data.totalDebt * 0.03));
            changed = true;
          }
          if (changed) {
            onStepDataChange(prefill);
          }
        }
      } catch {
        // No Plaid data
      } finally {
        setLoading(false);
      }
    }
    fetchFinancialData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleChange(field: string, value: string) {
    onStepDataChange({ ...stepData, [field]: value });
  }

  // Calculate derived metrics
  const annualIncome = parseFloat(income) || 0;
  const monthlyIncome = annualIncome / 12;
  const monthlyDebtVal = parseFloat(monthlyDebt) || 0;
  const savingsVal = parseFloat(savings) || 0;
  const homePriceVal = parseFloat(homePrice) || 0;

  const dtiRatio =
    monthlyIncome > 0 ? Math.round((monthlyDebtVal / monthlyIncome) * 100) : 0;
  const affordablePrice =
    monthlyIncome > 0 ? Math.round(monthlyIncome * 0.28 * 12 * 4.5) : 0;
  const downPaymentPct =
    homePriceVal > 0 ? Math.round((savingsVal / homePriceVal) * 100) : 0;

  // Update derived values
  useEffect(() => {
    if (annualIncome > 0 || savingsVal > 0 || homePriceVal > 0) {
      onStepDataChange({
        ...stepData,
        dtiRatio,
        affordablePrice,
        downPaymentPct,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dtiRatio, affordablePrice, downPaymentPct]);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Input fields */}
      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium">
            Annual Household Income
          </label>
          <div className="relative mt-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              $
            </span>
            <input
              type="number"
              value={income}
              onChange={(e) => handleChange("income", e.target.value)}
              disabled={isReadOnly}
              placeholder="75000"
              className="w-full rounded-md border bg-background py-2 pl-7 pr-3 text-sm disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">
            Total Savings for Down Payment
          </label>
          <div className="relative mt-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              $
            </span>
            <input
              type="number"
              value={savings}
              onChange={(e) => handleChange("savings", e.target.value)}
              disabled={isReadOnly}
              placeholder="30000"
              className="w-full rounded-md border bg-background py-2 pl-7 pr-3 text-sm disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium">Monthly Debt Payments</label>
          <div className="relative mt-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              $
            </span>
            <input
              type="number"
              value={monthlyDebt}
              onChange={(e) => handleChange("monthlyDebt", e.target.value)}
              disabled={isReadOnly}
              placeholder="500"
              className="w-full rounded-md border bg-background py-2 pl-7 pr-3 text-sm disabled:opacity-60"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium">
              Desired Home Price
            </label>
            <div className="relative mt-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                $
              </span>
              <input
                type="number"
                value={homePrice}
                onChange={(e) => handleChange("homePrice", e.target.value)}
                disabled={isReadOnly}
                placeholder="350000"
                className="w-full rounded-md border bg-background py-2 pl-7 pr-3 text-sm disabled:opacity-60"
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">
              Location / ZIP Code
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => handleChange("location", e.target.value)}
              disabled={isReadOnly}
              placeholder="90210"
              className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-60"
            />
          </div>
        </div>
      </div>

      {/* Calculated metrics */}
      {annualIncome > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div
            className={`rounded-lg border p-4 ${
              dtiRatio <= 36
                ? "border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950/30"
                : dtiRatio <= 43
                  ? "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"
                  : "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30"
            }`}
          >
            <div className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-muted-foreground" />
              <p className="text-xs font-medium text-muted-foreground">
                Debt-to-Income
              </p>
            </div>
            <p className="mt-1 text-2xl font-bold">{dtiRatio}%</p>
            <p className="text-xs text-muted-foreground">
              {dtiRatio <= 36
                ? "Good - under 36%"
                : dtiRatio <= 43
                  ? "Acceptable - under 43%"
                  : "High - lenders prefer under 43%"}
            </p>
          </div>

          <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2">
              <Home className="h-4 w-4 text-muted-foreground" />
              <p className="text-xs font-medium text-muted-foreground">
                Estimated Affordable
              </p>
            </div>
            <p className="mt-1 text-2xl font-bold">
              ${affordablePrice.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">
              Based on 28% rule
            </p>
          </div>

          {homePriceVal > 0 && (
            <div
              className={`rounded-lg border p-4 ${
                downPaymentPct >= 20
                  ? "border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950/30"
                  : "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30"
              }`}
            >
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-muted-foreground" />
                <p className="text-xs font-medium text-muted-foreground">
                  Down Payment
                </p>
              </div>
              <p className="mt-1 text-2xl font-bold">{downPaymentPct}%</p>
              <p className="text-xs text-muted-foreground">
                {downPaymentPct >= 20
                  ? "Meets 20% to avoid PMI"
                  : "Under 20% - PMI likely required"}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
