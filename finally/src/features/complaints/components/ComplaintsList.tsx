"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { FileText, Loader2 } from "lucide-react";
import {
  formatCurrency,
  formatDate,
} from "@/features/design-system/lib/formatters";
import type { ComplaintStatus } from "../lib/types";

interface ComplaintListItem {
  id: string;
  companyName: string;
  product: string;
  status: ComplaintStatus;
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

export function ComplaintsList() {
  const [complaints, setComplaints] = useState<ComplaintListItem[]>([]);
  const [loading, setLoading] = useState(true);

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
    <div className="space-y-3">
      {complaints.map((complaint) => (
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
              </div>
            </div>
            <FileText className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
          </div>
        </Link>
      ))}
    </div>
  );
}
