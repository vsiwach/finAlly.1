"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Shield, Star } from "lucide-react";
import type { ProductScore } from "@/features/recommendations/lib/types";
import type { StepComponentProps } from "../../lib/types";

export function ReviewSelection({
  stepData,
  onStepDataChange,
  isReadOnly,
}: StepComponentProps) {
  const [topPicks, setTopPicks] = useState<ProductScore[]>([]);
  const [loading, setLoading] = useState(true);

  const selectedCards = (stepData.selectedCards as string[]) ?? [];
  const priorities = (stepData.priorities as string[]) ?? [];
  const monthlySpend = stepData.monthlySpend as string | undefined;
  const creditRange = stepData.creditRange as string | undefined;

  useEffect(() => {
    async function fetchTopPicks() {
      try {
        const res = await fetch(
          "/api/recommendations?category=credit_cards"
        );
        if (res.ok) {
          const data = await res.json();
          setTopPicks((data.products ?? []).slice(0, 3));
        }
      } catch {
        // Will show empty state
      } finally {
        setLoading(false);
      }
    }
    fetchTopPicks();
  }, []);

  function handleToggleCard(cardName: string) {
    const current = [...selectedCards];
    const idx = current.indexOf(cardName);
    if (idx >= 0) {
      current.splice(idx, 1);
    } else {
      current.push(cardName);
    }
    onStepDataChange({
      ...stepData,
      selectedCards: current,
      reviewedAt: new Date().toISOString(),
    });
  }

  function getScoreColor(score: number) {
    if (score >= 70) return "text-green-600 dark:text-green-400";
    if (score >= 40) return "text-amber-600 dark:text-amber-400";
    return "text-red-600 dark:text-red-400";
  }

  return (
    <div className="space-y-5">
      {/* Preferences summary */}
      <div className="rounded-lg border bg-muted/30 p-4">
        <p className="text-sm font-medium">Your Preferences</p>
        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
          {priorities.length > 0 && (
            <>
              <span className="text-muted-foreground">Priorities:</span>
              <span>
                {priorities
                  .map((p) =>
                    p
                      .replace(/_/g, " ")
                      .replace(/\b\w/g, (c) => c.toUpperCase())
                  )
                  .join(", ")}
              </span>
            </>
          )}
          {monthlySpend && (
            <>
              <span className="text-muted-foreground">Monthly spend:</span>
              <span>${Number(monthlySpend).toLocaleString()}</span>
            </>
          )}
          {creditRange && (
            <>
              <span className="text-muted-foreground">Credit score:</span>
              <span className="capitalize">
                {creditRange.replace(/_/g, " ")}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Top picks */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : topPicks.length > 0 ? (
        <div>
          <p className="text-sm font-medium">Top Picks for You</p>
          <div className="mt-3 space-y-3">
            {topPicks.map((pick, idx) => (
              <div
                key={pick.companyName + idx}
                className={`rounded-xl border p-4 transition-colors ${
                  selectedCards.includes(pick.productName)
                    ? "border-primary bg-primary/5"
                    : "hover:bg-muted/30"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      {idx === 0 && (
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                      )}
                      <h3 className="font-semibold">{pick.productName}</h3>
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {pick.companyName}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-3 text-sm">
                      <span>
                        Score:{" "}
                        <span
                          className={`font-bold ${getScoreColor(pick.overallScore)}`}
                        >
                          {pick.overallScore}/100
                        </span>
                      </span>
                      {pick.features.purchaseApr != null && (
                        <span>
                          APR:{" "}
                          <span className="font-medium">
                            {pick.features.purchaseApr}%
                          </span>
                        </span>
                      )}
                      {pick.features.annualFee != null && (
                        <span>
                          Annual Fee:{" "}
                          <span className="font-medium">
                            {Number(pick.features.annualFee) === 0
                              ? "None"
                              : `$${pick.features.annualFee}`}
                          </span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() =>
                        !isReadOnly && handleToggleCard(pick.productName)
                      }
                      disabled={isReadOnly}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        selectedCards.includes(pick.productName)
                          ? "bg-primary text-primary-foreground"
                          : "border hover:bg-muted"
                      } disabled:opacity-60`}
                    >
                      {selectedCards.includes(pick.productName)
                        ? "Selected"
                        : "Select"}
                    </button>
                    <a
                      href={`https://www.google.com/search?q=${encodeURIComponent(pick.productName + " " + pick.companyName + " apply")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                    >
                      Apply
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">
            No card recommendations available at this time.
          </p>
        </div>
      )}

      {/* Advocacy disclosure */}
      <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 dark:border-green-900 dark:bg-green-950/30">
        <div className="flex items-start gap-2">
          <Shield className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-600 dark:text-green-400" />
          <p className="text-xs text-green-800 dark:text-green-200">
            These recommendations are based on consumer complaint data and card
            features, not commissions. FinAlly has no financial relationships
            with any recommended companies.
          </p>
        </div>
      </div>
    </div>
  );
}
