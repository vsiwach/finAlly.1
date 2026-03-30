"use client";

import { useEffect, useState } from "react";
import { MapPin, TrendingUp, Users, Building2 } from "lucide-react";
import type { StepComponentProps } from "../../lib/types";

interface MarketData {
  medianRate: number | null;
  approvalRate: number | null;
  avgLoanAmount: number | null;
  commonLoanType: string | null;
  totalRecords: number;
  area: string;
  isNational: boolean;
}

export function ExploreMarket({
  stepData,
  onStepDataChange,
  isReadOnly,
}: StepComponentProps) {
  const [marketData, setMarketData] = useState<MarketData | null>(null);
  const [loading, setLoading] = useState(true);

  const location = (stepData.location as string) ?? "";

  useEffect(() => {
    async function fetchHMDA() {
      try {
        const params = new URLSearchParams();
        if (location) params.set("location", location);

        const res = await fetch(`/api/hmda?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setMarketData(data);
          onStepDataChange({
            ...stepData,
            marketData: data,
            exploredAt: new Date().toISOString(),
          });
        } else {
          // Use national fallback
          setMarketData({
            medianRate: 6.8,
            approvalRate: 72,
            avgLoanAmount: 315000,
            commonLoanType: "Conventional",
            totalRecords: 0,
            area: "National",
            isNational: true,
          });
          onStepDataChange({
            ...stepData,
            marketData: { isNational: true },
            exploredAt: new Date().toISOString(),
          });
        }
      } catch {
        // Fallback to national averages
        setMarketData({
          medianRate: 6.8,
          approvalRate: 72,
          avgLoanAmount: 315000,
          commonLoanType: "Conventional",
          totalRecords: 0,
          area: "National",
          isNational: true,
        });
      } finally {
        setLoading(false);
      }
    }
    fetchHMDA();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  if (!marketData) return null;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          {marketData.isNational
            ? "Showing national mortgage market averages."
            : `Mortgage market data for ${marketData.area}.`}
        </p>
      </div>

      {marketData.isNational && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          We do not have specific data for your location. These are national
          averages to give you a general benchmark.
        </div>
      )}

      {/* Market benchmarks */}
      <div className="grid gap-3 sm:grid-cols-2">
        {marketData.medianRate != null && (
          <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <p className="text-xs font-medium text-muted-foreground">
                Median Mortgage Rate
              </p>
            </div>
            <p className="mt-1 text-2xl font-bold">{marketData.medianRate}%</p>
            <p className="text-xs text-muted-foreground">
              {marketData.isNational
                ? "In your area, the median mortgage rate"
                : `In ${marketData.area}, the median mortgage rate`}{" "}
              is {marketData.medianRate}%
            </p>
          </div>
        )}

        {marketData.approvalRate != null && (
          <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              <p className="text-xs font-medium text-muted-foreground">
                Approval Rate
              </p>
            </div>
            <p className="mt-1 text-2xl font-bold">
              {marketData.approvalRate}%
            </p>
            <p className="text-xs text-muted-foreground">
              Lenders approved {marketData.approvalRate}% of applicants with
              similar profiles
            </p>
          </div>
        )}

        {marketData.avgLoanAmount != null && (
          <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <p className="text-xs font-medium text-muted-foreground">
                Average Loan Amount
              </p>
            </div>
            <p className="mt-1 text-2xl font-bold">
              ${marketData.avgLoanAmount.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground">
              Average loan amount in this area
            </p>
          </div>
        )}

        {marketData.commonLoanType && (
          <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
              <p className="text-xs font-medium text-muted-foreground">
                Most Common Loan Type
              </p>
            </div>
            <p className="mt-1 text-2xl font-bold">
              {marketData.commonLoanType}
            </p>
            <p className="text-xs text-muted-foreground">
              The most common loan type in your area
            </p>
          </div>
        )}
      </div>

      <div className="rounded-lg border bg-muted/30 px-4 py-3">
        <p className="text-xs text-muted-foreground">
          <strong>About this data:</strong> These benchmarks come from HMDA
          (Home Mortgage Disclosure Act) data, which lenders are required to
          report. This is market context to help you understand what is typical
          in your area -- not a prediction of what rate you will receive.
        </p>
      </div>
    </div>
  );
}
