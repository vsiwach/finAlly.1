"use client";

import { useEffect } from "react";
import { ArrowUp, ArrowDown, Minus } from "lucide-react";
import type { StepComponentProps } from "../../lib/types";

interface ComparisonMetric {
  label: string;
  yours: string;
  area: string;
  status: "above" | "below" | "near";
}

export function ReviewProfile({
  stepData,
  onStepDataChange,
  isReadOnly,
}: StepComponentProps) {
  // Mark as reviewed on mount
  useEffect(() => {
    if (!stepData.profileReviewed) {
      onStepDataChange({ ...stepData, profileReviewed: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const income = parseFloat(stepData.income as string) || 0;
  const savings = parseFloat(stepData.savings as string) || 0;
  const monthlyDebt = parseFloat(stepData.monthlyDebt as string) || 0;
  const homePrice = parseFloat(stepData.homePrice as string) || 0;
  const dtiRatio = (stepData.dtiRatio as number) ?? 0;
  const downPaymentPct = (stepData.downPaymentPct as number) ?? 0;
  const creditRange = (stepData.creditRange as string) ?? "";
  const marketData = (stepData.marketData as Record<string, unknown>) ?? {};

  // Area benchmarks (from HMDA data or national defaults)
  const areaDTI = 36;
  const areaDownPayment = 15;
  const areaIncome = 85000;
  const areaLoanAmount = (marketData.avgLoanAmount as number) ?? 315000;

  function getStatus(yours: number, benchmark: number, lowerIsBetter = false): "above" | "below" | "near" {
    const ratio = yours / benchmark;
    if (lowerIsBetter) {
      if (ratio <= 0.85) return "above"; // actually better
      if (ratio >= 1.15) return "below"; // actually worse
      return "near";
    }
    if (ratio >= 1.15) return "above";
    if (ratio <= 0.85) return "below";
    return "near";
  }

  const metrics: ComparisonMetric[] = [
    {
      label: "Annual Income",
      yours: income > 0 ? `$${income.toLocaleString()}` : "Not provided",
      area: `$${areaIncome.toLocaleString()}`,
      status: income > 0 ? getStatus(income, areaIncome) : "near",
    },
    {
      label: "Debt-to-Income Ratio",
      yours: dtiRatio > 0 ? `${dtiRatio}%` : "Not calculated",
      area: `${areaDTI}%`,
      status: dtiRatio > 0 ? getStatus(dtiRatio, areaDTI, true) : "near",
    },
    {
      label: "Down Payment",
      yours: downPaymentPct > 0 ? `${downPaymentPct}%` : "Not calculated",
      area: `${areaDownPayment}%`,
      status: downPaymentPct > 0 ? getStatus(downPaymentPct, areaDownPayment) : "near",
    },
  ];

  // Generate strengths and improvements
  const strengths: string[] = [];
  const improvements: string[] = [];

  if (income > areaIncome) {
    strengths.push("Your income exceeds the area median.");
  } else if (income > 0 && income < areaIncome) {
    improvements.push("Your income is below the area median for approved applicants.");
  }

  if (dtiRatio > 0 && dtiRatio <= 36) {
    strengths.push("Your debt-to-income ratio is in the healthy range.");
  } else if (dtiRatio > 43) {
    improvements.push("Your DTI ratio is above 43% -- most lenders prefer below this threshold.");
  } else if (dtiRatio > 36) {
    improvements.push("Reducing your DTI below 36% would strengthen your application.");
  }

  if (downPaymentPct >= 20) {
    strengths.push("Your savings for down payment exceeds 20%, avoiding PMI.");
  } else if (downPaymentPct > 0 && downPaymentPct < 20) {
    improvements.push("Aim for 20% down payment to avoid private mortgage insurance (PMI).");
  }

  function getStatusColor(status: string) {
    switch (status) {
      case "above":
        return "text-green-600 dark:text-green-400";
      case "below":
        return "text-red-600 dark:text-red-400";
      default:
        return "text-amber-600 dark:text-amber-400";
    }
  }

  function StatusIcon({ status }: { status: string }) {
    switch (status) {
      case "above":
        return <ArrowUp className="h-4 w-4 text-green-600 dark:text-green-400" />;
      case "below":
        return <ArrowDown className="h-4 w-4 text-red-600 dark:text-red-400" />;
      default:
        return <Minus className="h-4 w-4 text-amber-600 dark:text-amber-400" />;
    }
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        See how your financial profile compares to approved mortgage applicants
        in your area.
      </p>

      {/* Comparison table */}
      <div className="overflow-hidden rounded-xl border">
        <table className="w-full">
          <thead>
            <tr className="border-b bg-muted/30">
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                Metric
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                Your Profile
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                Area Median
              </th>
              <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground">
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((metric) => (
              <tr key={metric.label} className="border-b last:border-0">
                <td className="px-4 py-3 text-sm font-medium">
                  {metric.label}
                </td>
                <td className="px-4 py-3 text-sm font-semibold">
                  {metric.yours}
                </td>
                <td className="px-4 py-3 text-sm text-muted-foreground">
                  {metric.area}
                </td>
                <td className="px-4 py-3 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <StatusIcon status={metric.status} />
                    <span
                      className={`text-xs font-medium capitalize ${getStatusColor(metric.status)}`}
                    >
                      {metric.status === "above"
                        ? "Strong"
                        : metric.status === "below"
                          ? "Improve"
                          : "Average"}
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Strengths */}
      {strengths.length > 0 && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-900 dark:bg-green-950/30">
          <p className="text-sm font-medium text-green-800 dark:text-green-200">
            Strengths
          </p>
          <ul className="mt-2 space-y-1">
            {strengths.map((s, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-sm text-green-700 dark:text-green-300"
              >
                <ArrowUp className="mt-0.5 h-3 w-3 flex-shrink-0" />
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Areas to improve */}
      {improvements.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
          <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
            Areas to Strengthen
          </p>
          <ul className="mt-2 space-y-1">
            {improvements.map((s, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-sm text-amber-700 dark:text-amber-300"
              >
                <ArrowDown className="mt-0.5 h-3 w-3 flex-shrink-0" />
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
