"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Shield, RefreshCw } from "lucide-react";
import { formatCurrency } from "@/features/design-system/lib/formatters";
import { IssueCard, type IssueCardData } from "./IssueCard";

interface IssueCounts {
  total: number;
  new: number;
  high: number;
  medium: number;
  low: number;
}

export function IssuesDashboard() {
  const [issues, setIssues] = useState<IssueCardData[]>([]);
  const [counts, setCounts] = useState<IssueCounts | null>(null);
  const [severityFilter, setSeverityFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isPending, startTransition] = useTransition();
  const [isRunning, setIsRunning] = useState(false);

  const fetchIssues = useCallback(async () => {
    const params = new URLSearchParams();
    params.set("counts", "true");
    if (severityFilter) params.set("severity", severityFilter);
    if (typeFilter) params.set("type", typeFilter);
    if (statusFilter) params.set("status", statusFilter);

    try {
      const res = await fetch(`/api/detection?${params.toString()}`);
      if (!res.ok) return;
      const data = await res.json();
      setIssues(data.issues ?? []);
      setCounts(data.counts ?? null);
    } catch (err) {
      console.error("Failed to fetch issues:", err);
    }
  }, [severityFilter, typeFilter, statusFilter]);

  useEffect(() => {
    startTransition(() => {
      fetchIssues();
    });
  }, [fetchIssues]);

  async function handleRunDetection() {
    setIsRunning(true);
    try {
      const res = await fetch("/api/detection/run", { method: "POST" });
      if (res.ok) {
        await fetchIssues();
      }
    } catch (err) {
      console.error("Detection run failed:", err);
    } finally {
      setIsRunning(false);
    }
  }

  function handleDismiss(id: string) {
    setIssues((prev) => prev.filter((i) => i.id !== id));
    // Refresh counts
    fetchIssues();
  }

  // Sort: severity DESC (high > medium > low), then detectedAt DESC
  const severityOrder = { high: 0, medium: 1, low: 2 } as const;
  const sortedIssues = [...issues].sort((a, b) => {
    const sevDiff = severityOrder[a.severity] - severityOrder[b.severity];
    if (sevDiff !== 0) return sevDiff;
    return new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime();
  });

  const totalSavings = issues.reduce(
    (sum, i) => sum + (i.estimatedImpact ?? 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Summary stats */}
      {counts && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Total Issues" value={String(counts.total)} />
          <StatCard
            label="Potential Savings"
            value={totalSavings > 0 ? formatCurrency(totalSavings) : "--"}
          />
          <StatCard
            label="High Severity"
            value={String(counts.high)}
            highlight={counts.high > 0 ? "red" : undefined}
          />
          <StatCard
            label="New Issues"
            value={String(counts.new)}
            highlight={counts.new > 0 ? "amber" : undefined}
          />
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <Select value={severityFilter} onValueChange={(val) => setSeverityFilter(val ?? "")}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="All severity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All severity</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>

          <Select value={typeFilter} onValueChange={(val) => setTypeFilter(val ?? "")}>
            <SelectTrigger className="w-[160px]">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All types</SelectItem>
              <SelectItem value="excessive_fee">Excessive Fees</SelectItem>
              <SelectItem value="unfavorable_rate">Unfavorable Rates</SelectItem>
              <SelectItem value="suspicious_pattern">Suspicious Patterns</SelectItem>
              <SelectItem value="compliance_flag">Compliance Flags</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={(val) => setStatusFilter(val ?? "")}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="All status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">All status</SelectItem>
              <SelectItem value="new">New</SelectItem>
              <SelectItem value="viewed">Viewed</SelectItem>
              <SelectItem value="dismissed">Dismissed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Button
          onClick={handleRunDetection}
          disabled={isRunning}
          className="gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${isRunning ? "animate-spin" : ""}`} />
          {isRunning ? "Scanning..." : "Run Detection"}
        </Button>
      </div>

      {/* Issues list */}
      {isPending ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border bg-muted/50"
            />
          ))}
        </div>
      ) : sortedIssues.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-12 text-center">
          <Shield className="mb-4 h-12 w-12 text-green-500" />
          <p className="text-lg font-medium">No issues detected</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Your accounts look good! We will keep monitoring for you.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedIssues.map((issue) => (
            <IssueCard
              key={issue.id}
              issue={issue}
              onDismiss={handleDismiss}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: "red" | "amber";
}) {
  const highlightClass =
    highlight === "red"
      ? "border-red-200 dark:border-red-800"
      : highlight === "amber"
        ? "border-amber-200 dark:border-amber-800"
        : "";

  return (
    <div
      className={`rounded-xl border bg-card p-4 shadow-sm ${highlightClass}`}
    >
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  );
}
