"use client";

import { useEffect } from "react";
import { FileText, DollarSign, Building2, Scale } from "lucide-react";
import type { StepComponentProps } from "../../lib/types";

export function ReviewCase({
  stepData,
  onStepDataChange,
  isReadOnly,
}: StepComponentProps) {
  // Mark step as visited on mount
  useEffect(() => {
    if (!stepData.reviewed) {
      onStepDataChange({ ...stepData, reviewed: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const issueTitle = stepData.issueTitle as string | undefined;
  const amount = stepData.amount as number | undefined;
  const merchant = stepData.merchant as string | undefined;
  const institutionName = stepData.institutionName as string | undefined;
  const date = stepData.date as string | undefined;
  const notes = stepData.notes as string | undefined;
  const evidenceTypes = (stepData.evidenceTypes as string[]) ?? [];
  const evidence = (stepData.evidence as Record<string, unknown>[]) ?? [];
  const regulation = stepData.regulation as string | undefined;
  const description = stepData.description as string | undefined;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Review your dispute details before taking action. Use the Back button to
        make changes.
      </p>

      {/* Charge details */}
      <div className="rounded-lg border p-4">
        <div className="flex items-center gap-2 text-sm font-medium">
          <DollarSign className="h-4 w-4 text-muted-foreground" />
          Disputed Charge
        </div>
        <div className="mt-3 grid gap-2 text-sm">
          {issueTitle && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Issue</span>
              <span className="font-medium">{issueTitle}</span>
            </div>
          )}
          {amount != null && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-bold text-red-600 dark:text-red-400">
                ${Number(amount).toFixed(2)}
              </span>
            </div>
          )}
          {(merchant || institutionName) && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Company</span>
              <span>{merchant || institutionName}</span>
            </div>
          )}
          {date && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date</span>
              <span>{date}</span>
            </div>
          )}
        </div>
      </div>

      {/* Evidence summary */}
      <div className="rounded-lg border p-4">
        <div className="flex items-center gap-2 text-sm font-medium">
          <FileText className="h-4 w-4 text-muted-foreground" />
          Evidence Gathered
        </div>
        <div className="mt-3 space-y-2">
          {evidenceTypes.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground">Evidence types:</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {evidenceTypes.map((type) => (
                  <span
                    key={type}
                    className="inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium"
                  >
                    {type.replace(/_/g, " ")}
                  </span>
                ))}
              </div>
            </div>
          )}
          {evidence.length > 0 && (
            <div>
              <p className="text-xs text-muted-foreground">
                {evidence.length} supporting transaction
                {evidence.length !== 1 ? "s" : ""} included
              </p>
            </div>
          )}
          {notes && (
            <div>
              <p className="text-xs text-muted-foreground">Your description:</p>
              <p className="mt-1 whitespace-pre-wrap rounded-md bg-muted/50 p-3 text-sm">
                {notes}
              </p>
            </div>
          )}
          {description && !notes && (
            <div>
              <p className="text-xs text-muted-foreground">Description:</p>
              <p className="mt-1 rounded-md bg-muted/50 p-3 text-sm">
                {description}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Regulation info */}
      {regulation && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/30">
          <div className="flex items-center gap-2 text-sm font-medium text-blue-800 dark:text-blue-200">
            <Scale className="h-4 w-4" />
            Applicable Regulation
          </div>
          <p className="mt-1 text-sm text-blue-700 dark:text-blue-300">
            This may involve {regulation}. This regulation provides consumer
            protections that may apply to your dispute.
          </p>
        </div>
      )}

      {/* Company info */}
      {(merchant || institutionName) && (
        <div className="rounded-lg border p-4">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            Company
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {merchant || institutionName}
          </p>
        </div>
      )}
    </div>
  );
}
