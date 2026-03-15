"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ResultsPage } from "@/features/checkup/components/results-page";
import type { AssessmentResult } from "@/features/checkup/actions/submit-assessment";

export default function CheckupResultsPage() {
  const router = useRouter();
  const [result, setResult] = useState<AssessmentResult | null>(null);

  useEffect(() => {
    const stored = sessionStorage.getItem("checkup-result");
    if (!stored) {
      // No results in session -- redirect to take the checkup
      router.replace("/checkup");
      return;
    }

    try {
      const parsed = JSON.parse(stored) as AssessmentResult;
      setResult(parsed);
    } catch {
      router.replace("/checkup");
    }
  }, [router]);

  if (!result) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-muted border-t-brand-600" />
      </div>
    );
  }

  return (
    <ResultsPage
      score={result.score}
      insights={result.insights}
      saved={result.saved}
      resultId={result.id}
    />
  );
}
