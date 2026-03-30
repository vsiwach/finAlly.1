"use client";

import { useState } from "react";
import Link from "next/link";
import { Shield, FileText, Copy, Check, ExternalLink } from "lucide-react";
import type { StepComponentProps } from "../../lib/types";

export function FileAction({
  stepData,
  onStepDataChange,
  workflowMetadata,
  isReadOnly,
}: StepComponentProps) {
  const [copied, setCopied] = useState(false);

  const issueId = stepData.issueId as string | undefined;
  const issueTitle = stepData.issueTitle as string | undefined;
  const amount = stepData.amount as number | undefined;
  const merchant = stepData.merchant as string | undefined;
  const institutionName = stepData.institutionName as string | undefined;
  const notes = stepData.notes as string | undefined;
  const date = stepData.date as string | undefined;
  const evidence = (stepData.evidence as Record<string, unknown>[]) ?? [];
  const actionTaken = stepData.actionTaken as string | undefined;

  const workflowId = workflowMetadata.workflowId as string | undefined;
  const companyName = merchant || institutionName || "the company";

  // Build complaint link with query params
  const complaintParams = new URLSearchParams();
  if (issueId) complaintParams.set("issueId", issueId);
  if (workflowId) complaintParams.set("fromWorkflow", workflowId);
  const complaintUrl = `/dashboard/complaints/new?${complaintParams.toString()}`;

  // Generate dispute letter template
  const disputeLetter = generateDisputeLetter({
    companyName,
    issueTitle: issueTitle ?? "disputed charge",
    amount,
    date,
    notes,
    evidenceCount: evidence.length,
  });

  async function handleCopyLetter() {
    try {
      await navigator.clipboard.writeText(disputeLetter);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for clipboard API failures
    }
  }

  function handleSelectAction(action: "cfpb_complaint" | "bank_dispute") {
    onStepDataChange({
      ...stepData,
      actionTaken: action,
      completedAt: new Date().toISOString(),
    });
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Choose how you want to proceed with your dispute. You can do both -- many
        consumers find that filing a CFPB complaint alongside a bank dispute
        leads to faster resolution.
      </p>

      {/* Option 1: File CFPB Complaint */}
      <div
        className={`rounded-xl border-2 p-5 transition-colors ${
          actionTaken === "cfpb_complaint"
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50"
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300">
            <Shield className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold">File a CFPB Complaint</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              We will help you draft a formal complaint to the Consumer Financial
              Protection Bureau. The CFPB forwards complaints to the company,
              who must respond within 15 days. Companies often resolve issues
              faster when a CFPB complaint is on file.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <Link
                href={complaintUrl}
                onClick={() =>
                  !isReadOnly && handleSelectAction("cfpb_complaint")
                }
                className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                Draft Complaint
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              {actionTaken === "cfpb_complaint" && (
                <span className="inline-flex items-center gap-1 text-sm font-medium text-green-600 dark:text-green-400">
                  <Check className="h-4 w-4" />
                  Selected
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Option 2: Dispute with Bank */}
      <div
        className={`rounded-xl border-2 p-5 transition-colors ${
          actionTaken === "bank_dispute"
            ? "border-primary bg-primary/5"
            : "border-border hover:border-primary/50"
        }`}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
            <FileText className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold">Dispute Directly with Bank</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Use this pre-written dispute letter template to contact{" "}
              {companyName} directly. Send it via certified mail or through the
              bank's dispute resolution process.
            </p>

            {/* Dispute letter template */}
            <div className="mt-3 rounded-lg border bg-muted/30 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-muted-foreground">
                  Dispute Letter Template
                </p>
                <button
                  onClick={() => {
                    handleCopyLetter();
                    if (!isReadOnly) handleSelectAction("bank_dispute");
                  }}
                  disabled={isReadOnly}
                  className="inline-flex items-center gap-1 rounded-md border bg-background px-2.5 py-1 text-xs font-medium hover:bg-muted disabled:opacity-60"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-green-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy to Clipboard
                    </>
                  )}
                </button>
              </div>
              <pre className="mt-2 max-h-64 overflow-y-auto whitespace-pre-wrap text-xs leading-relaxed">
                {disputeLetter}
              </pre>
            </div>
            {actionTaken === "bank_dispute" && (
              <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-green-600 dark:text-green-400">
                <Check className="h-4 w-4" />
                Selected
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function generateDisputeLetter(params: {
  companyName: string;
  issueTitle: string;
  amount: number | undefined;
  date: string | undefined;
  notes: string | undefined;
  evidenceCount: number;
}): string {
  const today = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return `${today}

To: ${params.companyName}
Customer Dispute Department

Re: Formal Dispute - ${params.issueTitle}

Dear ${params.companyName} Dispute Department,

I am writing to formally dispute the following charge on my account:

  Charge: ${params.issueTitle}${params.amount != null ? `\n  Amount: $${Number(params.amount).toFixed(2)}` : ""}${params.date ? `\n  Date: ${params.date}` : ""}

${params.notes ? `Details:\n${params.notes}\n` : ""}I am requesting a full investigation of this charge and a correction to my account. ${params.evidenceCount > 0 ? `I have ${params.evidenceCount} supporting transaction record${params.evidenceCount !== 1 ? "s" : ""} available upon request.` : ""}

Under the Fair Credit Billing Act, I have the right to dispute billing errors. I request that you investigate this matter and provide a written response within 30 days.

Please send your response to the address on file for my account.

Sincerely,
[Your Name]
[Your Account Number]`;
}
