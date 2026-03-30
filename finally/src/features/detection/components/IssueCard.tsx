"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  TrendingUp,
  Search,
  Shield,
  ChevronDown,
  ChevronUp,
  FileText,
  X,
  Scale,
} from "lucide-react";
import Link from "next/link";
import { formatCurrency, formatDate } from "@/features/design-system/lib/formatters";

interface TransactionEvidence {
  transactionId: string;
  amount: number;
  date: string;
  name: string;
}

export interface IssueCardData {
  id: string;
  type: "excessive_fee" | "unfavorable_rate" | "suspicious_pattern" | "compliance_flag";
  severity: "high" | "medium" | "low";
  status: string;
  title: string;
  description: string;
  evidence: TransactionEvidence[];
  estimatedImpact: number | null;
  regulation: string | null;
  institutionName: string | null;
  detectedAt: string;
}

const SEVERITY_STYLES = {
  high: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  medium: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  low: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
} as const;

const TYPE_ICONS = {
  excessive_fee: AlertTriangle,
  unfavorable_rate: TrendingUp,
  suspicious_pattern: Search,
  compliance_flag: Shield,
} as const;

const REGULATION_INFO: Record<string, string> = {
  TILA: "Truth in Lending Act -- requires clear disclosure of loan terms and costs",
  FDCPA: "Fair Debt Collection Practices Act -- protects against abusive debt collection",
  EFTA: "Electronic Fund Transfer Act -- protects consumers using electronic payments",
  ECOA: "Equal Credit Opportunity Act -- prohibits credit discrimination",
  FCRA: "Fair Credit Reporting Act -- ensures accuracy of credit reports",
};

interface IssueCardProps {
  issue: IssueCardData;
  onDismiss?: (id: string) => void;
  onDraftComplaint?: (id: string) => void;
}

export function IssueCard({ issue, onDismiss, onDraftComplaint }: IssueCardProps) {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const [draftingComplaint, setDraftingComplaint] = useState(false);

  const Icon = TYPE_ICONS[issue.type];
  const isDisputable =
    issue.type === "excessive_fee" || issue.type === "suspicious_pattern";

  async function handleDraftComplaint() {
    setDraftingComplaint(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ issueId: issue.id }),
      });
      if (res.ok) {
        const data = await res.json();
        onDraftComplaint?.(issue.id);
        router.push(`/dashboard/complaints/${data.id}`);
      }
    } catch (err) {
      console.error("Failed to create complaint:", err);
    } finally {
      setDraftingComplaint(false);
    }
  }

  async function handleDismiss() {
    setDismissing(true);
    try {
      const res = await fetch(`/api/detection`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ issueId: issue.id, status: "dismissed" }),
      });
      if (res.ok) {
        onDismiss?.(issue.id);
      }
    } catch (err) {
      console.error("Failed to dismiss issue:", err);
    } finally {
      setDismissing(false);
    }
  }

  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex-shrink-0 rounded-lg bg-muted p-2">
          <Icon className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold">{issue.title}</h3>
            <Badge className={SEVERITY_STYLES[issue.severity]}>
              {issue.severity}
            </Badge>
            {issue.regulation && (
              <span
                className="cursor-help rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium uppercase"
                title={REGULATION_INFO[issue.regulation] ?? issue.regulation}
              >
                {issue.regulation}
              </span>
            )}
          </div>

          <p className="mt-1 text-sm text-muted-foreground">
            {issue.description}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            {issue.institutionName && (
              <span>{issue.institutionName}</span>
            )}
            <span>{formatDate(issue.detectedAt)}</span>
            {issue.estimatedImpact !== null && issue.estimatedImpact > 0 && (
              <span className="font-medium text-green-600 dark:text-green-400">
                Potential savings: {formatCurrency(issue.estimatedImpact)}
              </span>
            )}
          </div>

          {/* Evidence toggle */}
          {issue.evidence.length > 0 && (
            <div className="mt-3">
              <button
                className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
                {issue.evidence.length} transaction{issue.evidence.length !== 1 ? "s" : ""} as evidence
              </button>

              {expanded && (
                <div className="mt-2 space-y-1.5 rounded-lg bg-muted/50 p-3">
                  {issue.evidence.map((ev) => (
                    <div
                      key={ev.transactionId}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground">
                          {formatDate(ev.date)}
                        </span>
                        <span className="font-medium">{ev.name}</span>
                      </div>
                      <span className="font-semibold text-red-600 dark:text-red-400">
                        {formatCurrency(Math.abs(ev.amount))}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex flex-shrink-0 flex-col gap-1">
          {issue.status !== "dismissed" && (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground"
                onClick={handleDraftComplaint}
                disabled={draftingComplaint}
                title="Draft Complaint"
              >
                <FileText className="h-4 w-4" />
              </Button>
              {isDisputable && (
                <Link
                  href={`/dashboard/workflows/new?type=dispute&issueId=${issue.id}`}
                  title="Dispute this charge"
                  className="inline-flex h-7 items-center justify-center rounded-md border px-2.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <Scale className="h-4 w-4" />
                </Link>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground"
                onClick={handleDismiss}
                disabled={dismissing}
                title="Dismiss"
              >
                <X className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
