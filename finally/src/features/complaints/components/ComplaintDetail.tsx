"use client";

import { useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { formatDate } from "@/features/design-system/lib/formatters";
import { ComplaintEditor } from "./ComplaintEditor";
import { EscalationCard } from "./EscalationCard";
import type { ComplaintStatus, StatusHistoryEntry } from "../lib/types";

interface ComplaintSummary {
  id: string;
  status: ComplaintStatus;
  statusHistory: StatusHistoryEntry[];
}

const STATUS_COLORS: Record<ComplaintStatus, string> = {
  drafting: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  ready: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  submitted: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  company_responded: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  escalated: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  resolved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
};

const ESCALATION_ELIGIBLE: ComplaintStatus[] = [
  "submitted",
  "company_responded",
  "escalated",
];

export function ComplaintDetail({ complaintId }: { complaintId: string }) {
  const [summary, setSummary] = useState<ComplaintSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSummary() {
      try {
        const res = await fetch(`/api/complaints/${complaintId}`);
        if (res.ok) {
          const data = await res.json();
          setSummary({
            id: data.id,
            status: data.status,
            statusHistory: data.statusHistory ?? [],
          });
        }
      } catch (err) {
        console.error("Failed to fetch complaint summary:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchSummary();
  }, [complaintId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Complaint not found.
      </div>
    );
  }

  const sortedHistory = [...(summary.statusHistory || [])].reverse();
  const showEscalation = ESCALATION_ELIGIBLE.includes(summary.status);

  return (
    <div className="space-y-6">
      {/* Status Timeline */}
      {sortedHistory.length > 0 && (
        <div className="rounded-xl border bg-card p-4">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Status Timeline
          </h2>
          <div className="relative space-y-0">
            {sortedHistory.map((entry, i) => (
              <div key={`${entry.status}-${entry.date}`} className="flex items-start gap-3">
                {/* Timeline connector */}
                <div className="flex flex-col items-center">
                  <div
                    className={`h-3 w-3 rounded-full ${
                      i === 0
                        ? "bg-primary ring-2 ring-primary/20"
                        : "bg-muted-foreground/30"
                    }`}
                  />
                  {i < sortedHistory.length - 1 && (
                    <div className="h-8 w-px bg-border" />
                  )}
                </div>
                {/* Entry content */}
                <div className="flex items-center gap-2 pb-2">
                  <Badge
                    className={`text-xs ${STATUS_COLORS[entry.status as ComplaintStatus] ?? "bg-muted"}`}
                  >
                    {entry.status.replace("_", " ")}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(entry.date)}
                  </span>
                  {entry.note && (
                    <span className="text-xs text-muted-foreground">
                      -- {entry.note}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Complaint Editor (existing component) */}
      <ComplaintEditor complaintId={complaintId} />

      {/* Escalation Card (visible when status >= submitted) */}
      {showEscalation && <EscalationCard complaintId={complaintId} />}
    </div>
  );
}
