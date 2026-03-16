"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Copy, ExternalLink, Loader2 } from "lucide-react";
import {
  formatCurrency,
  formatDate,
} from "@/features/design-system/lib/formatters";
import { PortalGuide } from "./PortalGuide";
import type { ComplaintStatus } from "../lib/types";

interface TransactionEvidence {
  transactionId: string;
  amount: number;
  date: string;
  name: string;
}

interface ComplaintData {
  id: string;
  companyName: string;
  product: string;
  subProduct: string | null;
  issueCategory: string | null;
  narrative: string;
  evidence: TransactionEvidence[] | null;
  regulation: string | null;
  estimatedImpact: number | null;
  suggestedResolution: string | null;
  status: ComplaintStatus;
  statusHistory: Array<{ status: string; date: string; note?: string }>;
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

const STATUS_OPTIONS: ComplaintStatus[] = [
  "drafting",
  "ready",
  "submitted",
  "company_responded",
  "escalated",
  "resolved",
];

export function ComplaintEditor({ complaintId }: { complaintId: string }) {
  const [complaint, setComplaint] = useState<ComplaintData | null>(null);
  const [narrative, setNarrative] = useState("");
  const [loading, setLoading] = useState(true);
  const [drafting, setDrafting] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch complaint on mount
  useEffect(() => {
    async function fetchComplaint() {
      try {
        const res = await fetch(`/api/complaints/${complaintId}`);
        if (res.ok) {
          const data = await res.json();
          setComplaint(data);
          setNarrative(data.narrative ?? "");

          // Auto-draft if narrative is empty
          if (!data.narrative) {
            draftNarrative(complaintId);
          }
        }
      } catch (err) {
        console.error("Failed to fetch complaint:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchComplaint();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complaintId]);

  // AI narrative streaming
  async function draftNarrative(id: string) {
    setDrafting(true);
    try {
      const res = await fetch("/api/complaints/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ complaintId: id }),
      });

      if (!res.ok || !res.body) {
        setDrafting(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        // Parse SSE-formatted stream for text content
        const lines = chunk.split("\n");
        for (const line of lines) {
          if (line.startsWith("d:")) {
            try {
              const data = JSON.parse(line.slice(2));
              if (data.type === "text" && data.value) {
                fullText += data.value;
                setNarrative(fullText);
              }
            } catch {
              // Skip non-JSON lines
            }
          }
        }
      }

      // Auto-save the generated narrative
      if (fullText) {
        await saveNarrative(fullText);
      }
    } catch (err) {
      console.error("Failed to draft narrative:", err);
    } finally {
      setDrafting(false);
    }
  }

  // Debounced auto-save
  const saveNarrative = useCallback(
    async (text: string) => {
      setSaving(true);
      try {
        await fetch(`/api/complaints/${complaintId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ narrative: text }),
        });
      } catch (err) {
        console.error("Failed to save narrative:", err);
      } finally {
        setSaving(false);
      }
    },
    [complaintId]
  );

  function handleNarrativeChange(text: string) {
    setNarrative(text);
    // Debounce auto-save at 1 second
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      saveNarrative(text);
    }, 1000);
  }

  async function handleStatusChange(newStatus: string | null) {
    if (!complaint || !newStatus) return;
    try {
      await fetch(`/api/complaints/${complaintId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      setComplaint({ ...complaint, status: newStatus as ComplaintStatus });
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  }

  // Character count styling
  const charCount = narrative.length;
  const charColor =
    charCount > 3900
      ? "text-red-600 dark:text-red-400"
      : charCount > 3500
        ? "text-amber-600 dark:text-amber-400"
        : "text-green-600 dark:text-green-400";

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!complaint) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Complaint not found.
      </div>
    );
  }

  const evidence = (complaint.evidence ?? []) as TransactionEvidence[];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Complaint: {complaint.companyName}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {complaint.product} -- Created {formatDate(complaint.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={complaint.status} onValueChange={handleStatusChange}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s.replace("_", " ")}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Badge className={STATUS_COLORS[complaint.status]}>
            {complaint.status.replace("_", " ")}
          </Badge>
        </div>
      </div>

      {/* Side-by-side editor */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left panel: Evidence */}
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Evidence</h2>

          {complaint.regulation && (
            <div className="inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-sm">
              <span className="font-medium">Regulation:</span>
              <span className="rounded bg-background px-1.5 py-0.5 text-xs font-semibold uppercase">
                {complaint.regulation}
              </span>
            </div>
          )}

          {complaint.companyName && (
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Institution</p>
              <p className="font-medium">{complaint.companyName}</p>
            </div>
          )}

          {complaint.estimatedImpact != null && complaint.estimatedImpact > 0 && (
            <div className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">Estimated Impact</p>
              <p className="text-lg font-bold text-green-600 dark:text-green-400">
                {formatCurrency(complaint.estimatedImpact)}
              </p>
            </div>
          )}

          {evidence.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Transactions</h3>
              {evidence.map((ev) => (
                <div
                  key={ev.transactionId}
                  className="flex items-center justify-between rounded-lg bg-muted/50 p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{ev.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(ev.date)}
                    </p>
                  </div>
                  <span className="font-semibold text-red-600 dark:text-red-400">
                    {formatCurrency(Math.abs(ev.amount))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right panel: Narrative editor */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Narrative</h2>
            <div className="flex items-center gap-2 text-xs">
              {saving && (
                <span className="text-muted-foreground">Saving...</span>
              )}
              {drafting && (
                <span className="flex items-center gap-1 text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  AI drafting...
                </span>
              )}
              <span className={charColor}>
                {charCount.toLocaleString()} / 3,900
              </span>
            </div>
          </div>

          <textarea
            className="min-h-[400px] w-full rounded-lg border bg-background p-4 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-ring"
            value={narrative}
            onChange={(e) => handleNarrativeChange(e.target.value)}
            placeholder={
              drafting
                ? "AI is drafting your complaint narrative..."
                : "Write your complaint narrative here..."
            }
          />

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(narrative);
              }}
            >
              <Copy className="mr-1.5 h-3.5 w-3.5" />
              Copy narrative
            </Button>
            {!drafting && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => draftNarrative(complaintId)}
              >
                Regenerate draft
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Portal Guide */}
      <PortalGuide complaint={complaint} />
    </div>
  );
}
