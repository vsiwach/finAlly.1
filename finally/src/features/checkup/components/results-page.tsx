"use client";

import Link from "next/link";
import { MessageSquare, BookmarkPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Insight } from "@/features/checkup/lib/insights";
import { ScoreGauge } from "./score-gauge";
import { BenchmarkCompare } from "./benchmark-compare";
import { InsightCard } from "./insight-card";

interface ResultsPageProps {
  score: number;
  insights: Insight[];
  saved: boolean;
  resultId: string | null;
}

export function ResultsPage({ score, insights, saved, resultId }: ResultsPageProps) {
  // Build suggested chat prompt from weakest insight
  const weakestInsight = insights[0];
  const suggestedQuestion = weakestInsight
    ? `How can I improve my ${weakestInsight.title.toLowerCase()}?`
    : "What steps can I take to improve my financial well-being?";

  const chatUrl = resultId
    ? `/chat?q=${encodeURIComponent(suggestedQuestion)}&checkupId=${resultId}`
    : `/chat?q=${encodeURIComponent(suggestedQuestion)}`;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-12">
      {/* Score section */}
      <div className="mb-10 text-center">
        <h1 className="mb-2 text-2xl font-bold sm:text-3xl">
          Your Financial Well-Being Score
        </h1>
        <p className="mb-8 text-muted-foreground">
          Based on the CFPB Financial Well-Being Scale
        </p>
        <ScoreGauge score={score} />
      </div>

      {/* Benchmark comparison */}
      <div className="mb-10">
        <BenchmarkCompare score={score} />
      </div>

      {/* Insight cards */}
      {insights.length > 0 && (
        <div className="mb-10">
          <h2 className="mb-4 text-xl font-semibold">Areas to Explore</h2>
          <div className="grid gap-4">
            {insights.map((insight) => (
              <InsightCard key={insight.title} insight={insight} />
            ))}
          </div>
        </div>
      )}

      {/* Chat prompt section */}
      <div className="rounded-xl border bg-card p-6 text-center">
        <MessageSquare className="mx-auto mb-3 h-8 w-8 text-brand-600 dark:text-brand-400" />
        <h2 className="mb-2 text-lg font-semibold">
          Have questions about your results?
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Chat with our AI advocate powered by CFPB data to get personalized guidance.
        </p>
        <Button render={<Link href={chatUrl} />} size="lg">
          {weakestInsight
            ? `Ask: How can I improve my ${weakestInsight.title.toLowerCase()}?`
            : "Start a conversation"}
        </Button>
      </div>

      {/* Save prompt for unauthenticated users */}
      {!saved && (
        <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <BookmarkPlus className="h-4 w-4" />
          <span>
            <Link
              href="/login"
              className="font-medium text-brand-600 hover:underline dark:text-brand-400"
            >
              Sign up
            </Link>{" "}
            to save your results and track progress over time.
          </span>
        </div>
      )}
    </div>
  );
}
