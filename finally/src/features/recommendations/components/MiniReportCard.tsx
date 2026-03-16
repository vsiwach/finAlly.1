"use client";

import { formatCompactNumber } from "@/features/design-system/lib/formatters";
import type { CompanyReportCard } from "@/features/company-intel/lib/report-card";

interface MiniReportCardProps {
  reportCard: CompanyReportCard;
  complaintScore: number;
}

function getScoreColor(score: number): string {
  if (score >= 70) return "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300";
  if (score >= 40) return "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300";
  return "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300";
}

/**
 * Compact report card showing key complaint metrics.
 * Designed to fit inside a comparison table cell.
 */
export function MiniReportCard({ reportCard, complaintScore }: MiniReportCardProps) {
  const timelyPct = Math.round((reportCard.timelyResponseRate ?? 0) * 100);
  const disputePct = Math.round((reportCard.disputeRate ?? 0) * 100);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <span
          className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-bold ${getScoreColor(complaintScore)}`}
        >
          {complaintScore}
        </span>
        <span className="text-xs text-muted-foreground">CFPB Score</span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
        <span className="text-muted-foreground">Timely response</span>
        <span className="font-medium">{timelyPct}%</span>
        <span className="text-muted-foreground">Dispute rate</span>
        <span className="font-medium">{disputePct}%</span>
        <span className="text-muted-foreground">Total complaints</span>
        <span className="font-medium">{formatCompactNumber(reportCard.totalComplaints)}</span>
      </div>
    </div>
  );
}
