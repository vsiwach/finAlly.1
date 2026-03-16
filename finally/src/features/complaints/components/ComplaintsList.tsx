"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FileText, Loader2 } from "lucide-react";
import {
  formatCurrency,
  formatDate,
} from "@/features/design-system/lib/formatters";
import type { ComplaintStatus, StatusHistoryEntry } from "../lib/types";

interface ComplaintListItem {
  id: string;
  companyName: string;
  product: string;
  status: ComplaintStatus;
  statusHistory: StatusHistoryEntry[];
  estimatedImpact: number | null;
  createdAt: string;
}

const STATUS_COLORS: Record<ComplaintStatus, string> = {
  drafting: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
  ready: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  submitted: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  company_responded: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
  escalated: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  resolved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
};

const FILTER_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "drafting", label: "Drafting" },
  { value: "submitted", label: "Submitted" },
  { value: "company_responded", label: "Company responded" },
  { value: "escalated", label: "Escalated" },
  { value: "resolved", label: "Resolved" },
];

function getLatestStatusEntry(history: StatusHistoryEntry[]): StatusHistoryEntry | null {
  if (!history || history.length === 0) return null;
  return history[history.length - 1];
}

export function ComplaintsList() {
  const [complaints, setComplaints] = useState<ComplaintListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    async function fetchComplaints() {
      try {
        const res = await fetch("/api/complaints");
        if (res.ok) {
          const data = await res.json();
          setComplaints(data.complaints ?? []);
        }
      } catch (err) {
        console.error("Failed to fetch complaints:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchComplaints();
  }, []);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return complaints;
    return complaints.filter((c) => c.status === statusFilter);
  }, [complaints, statusFilter]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (complaints.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-xl border bg-card p-12">
        <FileText className="h-10 w-10 text-muted-foreground" />
        <h3 className="text-lg font-semibold">No complaints yet</h3>
        <p className="text-center text-sm text-muted-foreground">
          When you draft a complaint from a detected issue, it will appear here.
          Go to your Dashboard to see detected issues.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Status filter */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Filter:</span>
        <Select value={statusFilter} onValueChange={(v) => v && setStatusFilter(v)}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FILTER_OPTIONS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {statusFilter !== "all" && (
          <span className="text-xs text-muted-foreground">
            {filtered.length} of {complaints.length}
          </span>
        )}
      </div>

      {/* Complaint cards */}
      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          No complaints match this filter.
        </p>
      ) : (
        filtered.map((complaint) => {
          const latestEntry = getLatestStatusEntry(complaint.statusHistory ?? []);
          return (
            <Link
              key={complaint.id}
              href={`/dashboard/complaints/${complaint.id}`}
              className="block rounded-xl border bg-card p-4 transition-colors hover:bg-muted/50"
            >
              <div className="flex items-center justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{complaint.companyName}</h3>
                    <Badge className={STATUS_COLORS[complaint.status]}>
                      {complaint.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                    <span>{complaint.product}</span>
                    <span>{formatDate(complaint.createdAt)}</span>
                    {complaint.estimatedImpact != null &&
                      complaint.estimatedImpact > 0 && (
                        <span className="font-medium text-green-600 dark:text-green-400">
                          Impact: {formatCurrency(complaint.estimatedImpact)}
                        </span>
                      )}
                    {latestEntry && (
                      <span className="text-xs">
                        Last update: {formatDate(latestEntry.date)}
                      </span>
                    )}
                  </div>
                </div>
                <FileText className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
              </div>
            </Link>
          );
        })
      )}
    </div>
  );
}
