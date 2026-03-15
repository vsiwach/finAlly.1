"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { getBenchmarks } from "@/features/checkup/actions/get-benchmarks";

type DemographicType = "age" | "income" | "education";

const DEMOGRAPHIC_OPTIONS: Record<DemographicType, { label: string; values: string[] }> = {
  age: {
    label: "Age",
    values: ["18-24", "25-34", "35-44", "45-54", "55-64", "65-74", "75+"],
  },
  income: {
    label: "Income",
    values: ["<25k", "25k-50k", "50k-75k", "75k-100k", ">100k"],
  },
  education: {
    label: "Education",
    values: ["Less than HS", "HS diploma", "Some college", "Bachelor's", "Graduate"],
  },
};

interface BenchmarkCompareProps {
  score: number;
}

export function BenchmarkCompare({ score }: BenchmarkCompareProps) {
  const [selectedType, setSelectedType] = useState<DemographicType | null>(null);
  const [selectedValue, setSelectedValue] = useState<string | null>(null);
  const [benchmark, setBenchmark] = useState<{
    scoreMean: number | null;
    scoreMedian: number | null;
    sampleSize: number | null;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleTypeSelect(type: DemographicType) {
    setSelectedType(type);
    setSelectedValue(null);
    setBenchmark(null);
  }

  function handleValueSelect(value: string) {
    setSelectedValue(value);
    startTransition(async () => {
      const result = await getBenchmarks(selectedType!, value);
      setBenchmark(result);
    });
  }

  const mean = benchmark?.scoreMean;
  const diff = mean != null ? score - mean : null;

  return (
    <div className="w-full rounded-xl border bg-card p-6">
      <h3 className="mb-4 text-lg font-semibold">Compare Your Score</h3>

      {/* Demographic type toggle */}
      <div className="mb-4 flex gap-2">
        {(Object.keys(DEMOGRAPHIC_OPTIONS) as DemographicType[]).map((type) => (
          <Button
            key={type}
            variant={selectedType === type ? "default" : "outline"}
            size="sm"
            onClick={() => handleTypeSelect(type)}
          >
            {DEMOGRAPHIC_OPTIONS[type].label}
          </Button>
        ))}
      </div>

      {/* Value selection */}
      {selectedType && (
        <div className="mb-4 flex flex-wrap gap-2">
          {DEMOGRAPHIC_OPTIONS[selectedType].values.map((value) => (
            <Button
              key={value}
              variant={selectedValue === value ? "default" : "outline"}
              size="sm"
              onClick={() => handleValueSelect(value)}
            >
              {value}
            </Button>
          ))}
        </div>
      )}

      {/* Result */}
      {isPending && (
        <p className="text-sm text-muted-foreground">Loading comparison...</p>
      )}

      {!isPending && benchmark && mean != null && diff != null && (
        <div className="rounded-lg bg-muted/50 p-4">
          <p className="text-base">
            You scored <span className="font-bold">{score}</span>.{" "}
            {selectedType === "age" && `People your age average `}
            {selectedType === "income" && `People in your income range average `}
            {selectedType === "education" && `People with similar education average `}
            <span className="font-bold">{mean}</span>.
          </p>
          <p className="mt-2 text-sm">
            {diff > 0 ? (
              <span className="font-medium text-green-600 dark:text-green-400">
                {diff} points above average
              </span>
            ) : diff < 0 ? (
              <span className="font-medium text-amber-600 dark:text-amber-400">
                {Math.abs(diff)} points below average
              </span>
            ) : (
              <span className="font-medium">Right at the average</span>
            )}
          </p>
        </div>
      )}

      {!isPending && benchmark === null && selectedValue && (
        <p className="text-sm text-muted-foreground">
          No benchmark data available for this group.
        </p>
      )}
    </div>
  );
}
