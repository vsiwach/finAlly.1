"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Building2, ExternalLink } from "lucide-react";
import { formatCompactNumber } from "@/features/design-system/lib/formatters";

interface CompanyComparison {
  complaintVolumePercentile: number;
  timelyResponseVsAvg: number;
  disputeRateVsAvg: number;
}

interface ReportCardSummary {
  companyName: string;
  totalComplaints: number;
  timelyResponseRate: number;
  disputeRate: number;
  industryComparison: CompanyComparison | null;
}

interface InstitutionScoreData {
  institutionName: string;
  cfpbName: string | null;
  reportCard: ReportCardSummary | null;
}

interface InstitutionScoresProps {
  onViewReport: (companyName: string) => void;
}

export function InstitutionScores({ onViewReport }: InstitutionScoresProps) {
  const [scores, setScores] = useState<InstitutionScoreData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchScores() {
      try {
        const res = await fetch("/api/company/my-institutions");
        if (!res.ok) return;
        const data = await res.json();
        setScores(Array.isArray(data) ? data : []);
      } catch {
        // Silently fail
      } finally {
        setLoading(false);
      }
    }
    fetchScores();
  }, []);

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl border bg-muted/50" />
        ))}
      </div>
    );
  }

  if (scores.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center">
        <Building2 className="mb-3 h-10 w-10 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          No connected institutions. Link your accounts to see their CFPB scores.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {scores.map((score) => (
        <div
          key={score.institutionName}
          className="flex items-center justify-between rounded-xl border bg-card p-4 shadow-sm"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-semibold">{score.institutionName}</h3>
              {score.cfpbName && score.cfpbName !== score.institutionName && (
                <span className="text-xs text-muted-foreground">
                  ({score.cfpbName})
                </span>
              )}
            </div>

            {score.reportCard ? (
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span>
                  {formatCompactNumber(score.reportCard.totalComplaints)} complaints
                </span>
                <span>
                  {Math.round(score.reportCard.timelyResponseRate * 100)}% timely
                </span>
                {score.reportCard.industryComparison && (
                  <IndustryIndicator
                    diff={score.reportCard.industryComparison.timelyResponseVsAvg}
                  />
                )}
              </div>
            ) : (
              <p className="mt-1 text-xs text-muted-foreground">
                No CFPB data available
              </p>
            )}
          </div>

          {score.reportCard && score.cfpbName && (
            <Button
              variant="ghost"
              size="sm"
              className="flex-shrink-0 gap-1.5"
              onClick={() => onViewReport(score.cfpbName!)}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              View full report
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}

function IndustryIndicator({ diff }: { diff: number }) {
  const pct = Math.round(diff * 100);
  const isGood = pct >= 0;

  return (
    <Badge
      variant="secondary"
      className={
        isGood
          ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
          : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
      }
    >
      {pct >= 0 ? "+" : ""}{pct}% vs avg
    </Badge>
  );
}
