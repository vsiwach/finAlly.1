"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";

interface IssueCounts {
  total: number;
  new: number;
  high: number;
  medium: number;
  low: number;
}

export function IssueBanner() {
  const [counts, setCounts] = useState<IssueCounts | null>(null);

  useEffect(() => {
    async function fetchCounts() {
      try {
        const res = await fetch("/api/detection?counts=true&limit=0");
        if (!res.ok) return;
        const data = await res.json();
        setCounts(data.counts);
      } catch {
        // Silently fail -- banner is non-critical
      }
    }
    fetchCounts();
  }, []);

  if (!counts || counts.new === 0) return null;

  const isHighSeverity = counts.high > 0;
  const bgColor = isHighSeverity
    ? "bg-red-50 border-red-200 dark:bg-red-950/30 dark:border-red-800"
    : "bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-800";
  const textColor = isHighSeverity
    ? "text-red-800 dark:text-red-200"
    : "text-amber-800 dark:text-amber-200";
  const iconColor = isHighSeverity
    ? "text-red-600 dark:text-red-400"
    : "text-amber-600 dark:text-amber-400";

  return (
    <Link
      href="/dashboard/issues"
      className={`flex items-center gap-3 rounded-lg border px-4 py-3 transition-colors hover:opacity-90 ${bgColor}`}
    >
      <AlertTriangle className={`h-5 w-5 flex-shrink-0 ${iconColor}`} />
      <div className={`flex-1 text-sm ${textColor}`}>
        <span className="font-semibold">{counts.new} new issue{counts.new !== 1 ? "s" : ""} detected</span>
        <span className="ml-2">
          ({counts.high > 0 ? `${counts.high} high` : ""}
          {counts.high > 0 && counts.medium > 0 ? ", " : ""}
          {counts.medium > 0 ? `${counts.medium} medium` : ""}
          {(counts.high > 0 || counts.medium > 0) && counts.low > 0 ? ", " : ""}
          {counts.low > 0 ? `${counts.low} low` : ""})
        </span>
      </div>
      <ArrowRight className={`h-4 w-4 flex-shrink-0 ${iconColor}`} />
    </Link>
  );
}
