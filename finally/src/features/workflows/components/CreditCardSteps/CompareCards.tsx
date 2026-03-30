"use client";

import { useEffect, useState } from "react";
import { ComparisonTable } from "@/shared/components/ComparisonTable";
import { AdvocacyDisclosure } from "@/shared/components/AdvocacyDisclosure";
import type { ProductScore } from "@/features/recommendations/lib/types";
import type { StepComponentProps } from "../../lib/types";

interface RecommendationData {
  products: ProductScore[];
  hasFeatureData: boolean;
  disclaimer: string | null;
}

export function CompareCards({
  stepData,
  onStepDataChange,
  isReadOnly,
}: StepComponentProps) {
  const [data, setData] = useState<RecommendationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const priorities = (stepData.priorities as string[]) ?? [];

  // Mark step as visited
  useEffect(() => {
    if (!stepData.compared) {
      onStepDataChange({ ...stepData, compared: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    async function fetchCards() {
      try {
        const res = await fetch(
          "/api/recommendations?category=credit_cards"
        );
        if (!res.ok) throw new Error("Failed to load credit card recommendations");
        const result = await res.json();
        setData(result);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load recommendations"
        );
      } finally {
        setLoading(false);
      }
    }
    fetchCards();
  }, []);

  // Sort products based on priorities
  function getSortedProducts(products: ProductScore[]): ProductScore[] {
    if (priorities.length === 0) return products;

    return [...products].sort((a, b) => {
      let scoreA = 0;
      let scoreB = 0;

      if (priorities.includes("low_apr")) {
        const aprA = a.features.purchaseApr as number | null;
        const aprB = b.features.purchaseApr as number | null;
        if (aprA != null && aprB != null) {
          scoreA += aprB - aprA; // lower APR is better
        }
      }
      if (priorities.includes("no_annual_fee")) {
        const feeA = a.features.annualFee as number | null;
        const feeB = b.features.annualFee as number | null;
        if (feeA != null && feeB != null) {
          scoreA += feeB - feeA; // lower fee is better
        }
      }

      return scoreB - scoreA;
    });
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 animate-pulse rounded-lg bg-muted" />
        <div className="overflow-hidden rounded-xl border">
          <div className="grid grid-cols-4 gap-px bg-muted">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse bg-background" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="text-sm text-muted-foreground">{error}</p>
      </div>
    );
  }

  if (!data || data.products.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-8 text-center">
        <p className="text-sm text-muted-foreground">
          No credit card recommendations available yet. Check back after more
          data has been collected.
        </p>
      </div>
    );
  }

  const sortedProducts = getSortedProducts(data.products);

  return (
    <div className="space-y-4">
      <AdvocacyDisclosure />

      {priorities.length > 0 && (
        <div className="rounded-lg border bg-muted/30 px-3 py-2">
          <p className="text-xs text-muted-foreground">
            Results sorted based on your priorities:{" "}
            <span className="font-medium text-foreground">
              {priorities
                .map((p) =>
                  p
                    .replace(/_/g, " ")
                    .replace(/\b\w/g, (c) => c.toUpperCase())
                )
                .join(", ")}
            </span>
          </p>
        </div>
      )}

      <ComparisonTable
        products={sortedProducts}
        category="credit_cards"
        hasFeatureData={data.hasFeatureData}
        disclaimer={data.disclaimer}
      />
    </div>
  );
}
