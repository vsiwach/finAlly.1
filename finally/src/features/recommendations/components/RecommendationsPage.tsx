"use client";

import { useEffect, useState } from "react";
import { ComparisonTable } from "@/shared/components/ComparisonTable";
import { AdvocacyDisclosure } from "@/shared/components/AdvocacyDisclosure";
import type { ProductCategory, RankedRecommendation } from "@/features/recommendations/lib/types";

const CATEGORIES: Array<{ value: ProductCategory; label: string }> = [
  { value: "credit_cards", label: "Credit Cards" },
  { value: "banking", label: "Banking" },
  { value: "loans", label: "Loans" },
  { value: "mortgages", label: "Mortgages" },
];

export function RecommendationsPage() {
  const [category, setCategory] = useState<ProductCategory>("credit_cards");
  const [data, setData] = useState<RankedRecommendation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    async function fetchRecommendations() {
      try {
        const res = await fetch(
          `/api/recommendations?category=${encodeURIComponent(category)}`
        );
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error ?? "Failed to load recommendations");
        }
        const result = await res.json();
        if (!cancelled) setData(result);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Unknown error");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchRecommendations();
    return () => {
      cancelled = true;
    };
  }, [category]);

  return (
    <div className="space-y-6">
      {/* Advocacy disclosure */}
      <AdvocacyDisclosure />

      {/* Category tabs */}
      <div className="flex gap-1 overflow-x-auto rounded-lg border bg-muted/30 p-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => setCategory(cat.value)}
            className={`flex-shrink-0 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
              category === cat.value
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <LoadingSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed p-8 text-center">
          <p className="text-sm text-muted-foreground">{error}</p>
        </div>
      ) : data ? (
        <ComparisonTable
          products={data.products}
          category={data.category}
          hasFeatureData={data.hasFeatureData}
          disclaimer={data.disclaimer}
        />
      ) : null}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {/* Disclaimer skeleton */}
      <div className="h-10 animate-pulse rounded-lg bg-muted" />
      {/* Table skeleton */}
      <div className="overflow-hidden rounded-xl border">
        <div className="grid grid-cols-4 gap-px bg-muted">
          {Array.from({ length: 16 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse bg-background" />
          ))}
        </div>
      </div>
    </div>
  );
}
