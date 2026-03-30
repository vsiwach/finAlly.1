"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CreditCard, Plus } from "lucide-react";
import type { StepComponentProps } from "../../lib/types";

interface DetectedIssue {
  id: string;
  title: string;
  description: string | null;
  severity: string | null;
  estimatedImpact: number | null;
  institutionName: string | null;
}

export function SelectCharge({
  stepData,
  onStepDataChange,
  workflowMetadata,
  isReadOnly,
}: StepComponentProps) {
  const [issues, setIssues] = useState<DetectedIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [showManual, setShowManual] = useState(false);
  const [manualForm, setManualForm] = useState({
    description: (stepData.description as string) ?? "",
    amount: (stepData.amount as string) ?? "",
    date: (stepData.date as string) ?? "",
    merchant: (stepData.merchant as string) ?? "",
  });

  const selectedIssueId = stepData.issueId as string | undefined;
  const prefilledIssueId = workflowMetadata.issueId as string | undefined;

  useEffect(() => {
    async function fetchIssues() {
      try {
        const res = await fetch("/api/detection?status=new");
        if (res.ok) {
          const data = await res.json();
          setIssues(data.issues ?? data ?? []);
        }
      } catch {
        // No issues available
      } finally {
        setLoading(false);
      }
    }
    fetchIssues();
  }, []);

  // Pre-fill from deep link if issueId is in metadata
  useEffect(() => {
    if (prefilledIssueId && !selectedIssueId && issues.length > 0) {
      const issue = issues.find((i) => i.id === prefilledIssueId);
      if (issue) {
        handleSelectIssue(issue);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefilledIssueId, issues]);

  function handleSelectIssue(issue: DetectedIssue) {
    onStepDataChange({
      issueId: issue.id,
      issueTitle: issue.title,
      amount: issue.estimatedImpact,
      merchant: issue.institutionName,
      institutionName: issue.institutionName,
      description: issue.description,
      evidence: { source: "detection", issueId: issue.id },
      isManual: false,
    });
  }

  function handleManualEntry() {
    onStepDataChange({
      issueTitle: manualForm.description,
      amount: parseFloat(manualForm.amount) || 0,
      merchant: manualForm.merchant,
      date: manualForm.date,
      description: manualForm.description,
      evidence: { source: "manual" },
      isManual: true,
    });
  }

  function getSeverityColor(severity: string | null) {
    switch (severity) {
      case "high":
        return "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30";
      case "medium":
        return "border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30";
      default:
        return "border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/30";
    }
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-20 animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Detected issues */}
      {issues.length > 0 && !showManual && (
        <>
          <p className="text-sm text-muted-foreground">
            Select the charge or issue you want to dispute:
          </p>
          <div className="space-y-3">
            {issues.map((issue) => (
              <button
                key={issue.id}
                onClick={() => !isReadOnly && handleSelectIssue(issue)}
                disabled={isReadOnly}
                className={`w-full rounded-lg border p-4 text-left transition-colors ${
                  selectedIssueId === issue.id
                    ? "border-primary bg-primary/5 ring-1 ring-primary"
                    : getSeverityColor(issue.severity) + " hover:shadow-sm"
                } disabled:cursor-not-allowed disabled:opacity-60`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <p className="font-medium">{issue.title}</p>
                    {issue.description && (
                      <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                        {issue.description}
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-3 text-xs text-muted-foreground">
                      {issue.institutionName && (
                        <span className="flex items-center gap-1">
                          <CreditCard className="h-3 w-3" />
                          {issue.institutionName}
                        </span>
                      )}
                      {issue.severity && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                            issue.severity === "high"
                              ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                              : issue.severity === "medium"
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                                : "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                          }`}
                        >
                          <AlertTriangle className="h-3 w-3" />
                          {issue.severity}
                        </span>
                      )}
                    </div>
                  </div>
                  {issue.estimatedImpact != null && (
                    <span className="text-lg font-bold text-red-600 dark:text-red-400">
                      ${issue.estimatedImpact.toFixed(2)}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
          <button
            onClick={() => setShowManual(true)}
            disabled={isReadOnly}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            Enter a charge manually instead
          </button>
        </>
      )}

      {/* Manual entry form */}
      {(issues.length === 0 || showManual) && (
        <div className="space-y-4">
          {issues.length === 0 && (
            <div className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
              <p>No detected issues found.</p>
              <p className="mt-1 text-xs">
                Connect your accounts for automatic charge detection, or enter
                the details manually below.
              </p>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="text-sm font-medium">
                Transaction Description
              </label>
              <input
                type="text"
                value={manualForm.description}
                onChange={(e) => {
                  setManualForm((f) => ({ ...f, description: e.target.value }));
                }}
                onBlur={handleManualEntry}
                disabled={isReadOnly}
                placeholder="e.g., Unauthorized charge from XYZ Corp"
                className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-60"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium">Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={manualForm.amount}
                  onChange={(e) => {
                    setManualForm((f) => ({ ...f, amount: e.target.value }));
                  }}
                  onBlur={handleManualEntry}
                  disabled={isReadOnly}
                  placeholder="0.00"
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-60"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Date</label>
                <input
                  type="date"
                  value={manualForm.date}
                  onChange={(e) => {
                    setManualForm((f) => ({ ...f, date: e.target.value }));
                  }}
                  onBlur={handleManualEntry}
                  disabled={isReadOnly}
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-60"
                />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium">Merchant / Company</label>
              <input
                type="text"
                value={manualForm.merchant}
                onChange={(e) => {
                  setManualForm((f) => ({ ...f, merchant: e.target.value }));
                }}
                onBlur={handleManualEntry}
                disabled={isReadOnly}
                placeholder="e.g., Bank of America"
                className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm disabled:opacity-60"
              />
            </div>
          </div>

          {showManual && issues.length > 0 && (
            <button
              onClick={() => setShowManual(false)}
              className="text-sm text-muted-foreground hover:text-foreground"
            >
              Back to detected issues
            </button>
          )}
        </div>
      )}
    </div>
  );
}
