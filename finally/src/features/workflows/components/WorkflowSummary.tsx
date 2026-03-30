"use client";

import Link from "next/link";
import {
  CheckCircle2,
  FileText,
  CreditCard,
  Home,
  ArrowLeft,
  ExternalLink,
} from "lucide-react";
import type {
  WorkflowDefinition,
  WorkflowInstance,
  WorkflowType,
} from "../lib/types";

interface WorkflowSummaryProps {
  definition: WorkflowDefinition;
  instance: WorkflowInstance;
  workflowType: WorkflowType;
}

export function WorkflowSummary({
  definition,
  instance,
  workflowType,
}: WorkflowSummaryProps) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Completion header */}
      <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-8 text-center">
        <CheckCircle2 className="h-12 w-12 text-green-500" />
        <h2 className="text-xl font-bold">Workflow Complete</h2>
        <p className="text-sm text-muted-foreground">
          You have completed the &quot;{definition.title}&quot; workflow.
        </p>
        {instance.completedAt && (
          <p className="text-xs text-muted-foreground">
            Completed on{" "}
            {new Date(instance.completedAt).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        )}
      </div>

      {/* Workflow-specific next steps */}
      {workflowType === "dispute" && (
        <DisputeNextSteps instance={instance} />
      )}
      {workflowType === "credit_card" && (
        <CreditCardNextSteps instance={instance} />
      )}
      {workflowType === "mortgage" && (
        <MortgageNextSteps instance={instance} />
      )}

      {/* Back to workflows */}
      <div className="flex justify-center">
        <Link
          href="/dashboard/workflows"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Workflows
        </Link>
      </div>
    </div>
  );
}

function DisputeNextSteps({ instance }: { instance: WorkflowInstance }) {
  const issueId = (instance.metadata?.issueId as string) ?? "";
  const complaintUrl = issueId
    ? `/dashboard/complaints/new?issueId=${encodeURIComponent(issueId)}`
    : "/dashboard/complaints/new";

  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Next Steps</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href={complaintUrl}
          className="flex items-start gap-3 rounded-lg border p-4 transition-colors hover:bg-muted/30"
        >
          <FileText className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" />
          <div>
            <p className="text-sm font-medium">File CFPB Complaint</p>
            <p className="text-xs text-muted-foreground">
              Submit a formal complaint through the CFPB portal with your
              collected evidence.
            </p>
          </div>
        </Link>
        <div className="flex items-start gap-3 rounded-lg border p-4">
          <FileText className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" />
          <div>
            <p className="text-sm font-medium">Dispute with Bank</p>
            <p className="text-xs text-muted-foreground">
              Contact your bank directly using the dispute letter template
              generated from your case details.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreditCardNextSteps({ instance }: { instance: WorkflowInstance }) {
  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Your Top Picks</h3>
      <p className="text-sm text-muted-foreground">
        Based on your preferences and our advocacy-ranked analysis, review your
        selected cards and apply directly through the card issuer websites.
      </p>
      <div className="flex items-start gap-3 rounded-lg border p-4">
        <CreditCard className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" />
        <div>
          <p className="text-sm font-medium">Apply Directly</p>
          <p className="text-xs text-muted-foreground">
            Visit the card issuer website to apply. Always apply directly -- not
            through third-party affiliate links.
          </p>
        </div>
      </div>
      <div className="rounded-lg border border-green-200 bg-green-50/50 p-3 text-xs text-green-800 dark:border-green-900 dark:bg-green-950/20 dark:text-green-200">
        Remember: These recommendations are ranked by consumer outcomes from
        CFPB data, not by affiliate commissions.
      </div>
    </div>
  );
}

function MortgageNextSteps({ instance }: { instance: WorkflowInstance }) {
  return (
    <div className="space-y-3">
      <h3 className="font-semibold">Your Mortgage Action Plan</h3>
      <div className="space-y-3">
        <div className="rounded-lg border p-4">
          <p className="text-sm font-medium">Readiness Checklist</p>
          <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
              Financial readiness assessed
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
              Market conditions reviewed
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
              Mortgage profile created
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
              Action plan generated
            </li>
          </ul>
        </div>

        <div className="flex items-start gap-3 rounded-lg border p-4">
          <Home className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" />
          <div>
            <p className="text-sm font-medium">Prepare Documents</p>
            <p className="text-xs text-muted-foreground">
              Gather pay stubs, tax returns, bank statements, and employment
              verification before contacting lenders.
            </p>
          </div>
        </div>

        <a
          href="https://www.consumerfinance.gov/owning-a-home/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border p-4 transition-colors hover:bg-muted/30"
        >
          <ExternalLink className="h-5 w-5 flex-shrink-0 text-primary" />
          <div>
            <p className="text-sm font-medium">
              CFPB Owning a Home Tools
            </p>
            <p className="text-xs text-muted-foreground">
              Use the CFPB tools to explore mortgage options, compare rates,
              and understand the home buying process.
            </p>
          </div>
        </a>
      </div>
    </div>
  );
}
