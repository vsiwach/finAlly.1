"use client";

import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Circle,
  FileText,
  ExternalLink,
  Building2,
} from "lucide-react";
import type { StepComponentProps } from "../../lib/types";

interface ChecklistItem {
  id: string;
  label: string;
  description: string;
  conditional?: boolean;
}

const DOCUMENTS_NEEDED = [
  "Recent pay stubs (last 30 days)",
  "Tax returns (last 2 years)",
  "Bank statements (last 2-3 months)",
  "Employment verification letter",
  "Photo ID",
  "Proof of assets (investment accounts, retirement)",
];

const CFPB_RESOURCES = [
  {
    label: "CFPB Mortgage Toolkit",
    url: "https://www.consumerfinance.gov/owning-a-home/",
  },
  {
    label: "Understanding Loan Estimates",
    url: "https://www.consumerfinance.gov/ask-cfpb/what-is-a-loan-estimate-en-1995/",
  },
  {
    label: "Closing Disclosure Guide",
    url: "https://www.consumerfinance.gov/ask-cfpb/what-is-a-closing-disclosure-en-1983/",
  },
  {
    label: "Mortgage Shopping Worksheet",
    url: "https://www.consumerfinance.gov/owning-a-home/process/compare/",
  },
];

export function NextSteps({
  stepData,
  onStepDataChange,
  isReadOnly,
}: StepComponentProps) {
  const [completedItems, setCompletedItems] = useState<string[]>(
    (stepData.checklist as string[]) ?? []
  );

  const dtiRatio = (stepData.dtiRatio as number) ?? 0;
  const downPaymentPct = (stepData.downPaymentPct as number) ?? 0;
  const creditRange = (stepData.creditRange as string) ?? "";

  // Build personalized checklist
  const checklist: ChecklistItem[] = [];

  if (dtiRatio > 43) {
    checklist.push({
      id: "reduce_debt",
      label: "Reduce monthly debt payments",
      description:
        "Your DTI is above 43%. Pay down credit cards or consolidate debt to improve your ratio.",
      conditional: true,
    });
  }

  if (downPaymentPct > 0 && downPaymentPct < 20) {
    checklist.push({
      id: "save_downpayment",
      label: "Aim for 20% down payment to avoid PMI",
      description:
        "Private mortgage insurance adds to your monthly payment. Saving more reduces long-term costs.",
      conditional: true,
    });
  }

  if (creditRange === "fair" || creditRange === "below") {
    checklist.push({
      id: "improve_credit",
      label: "Work on improving your credit score",
      description:
        "A higher credit score qualifies you for better rates. Pay bills on time and reduce credit utilization.",
      conditional: true,
    });
  }

  // Always included items
  checklist.push(
    {
      id: "get_preapproved",
      label: "Get pre-approved from multiple lenders",
      description:
        "Apply to at least 3 lenders within a 14-day window. Multiple inquiries in this period count as one on your credit report.",
    },
    {
      id: "compare_estimates",
      label: "Compare Loan Estimates side by side",
      description:
        "Every lender must provide a Loan Estimate within 3 business days. Compare interest rates, fees, and closing costs.",
    },
    {
      id: "review_toolkit",
      label: "Review CFPB's mortgage toolkit",
      description:
        "The CFPB provides free, unbiased tools and guides for every step of the homebuying process.",
    }
  );

  // Mark step as visited on mount
  useEffect(() => {
    onStepDataChange({
      ...stepData,
      nextStepsReviewed: true,
      checklist: completedItems,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleItem(id: string) {
    const updated = completedItems.includes(id)
      ? completedItems.filter((i) => i !== id)
      : [...completedItems, id];
    setCompletedItems(updated);
    onStepDataChange({
      ...stepData,
      checklist: updated,
    });
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        Based on your profile, here is your personalized action plan for mortgage
        readiness.
      </p>

      {/* Personalized checklist */}
      <div>
        <p className="text-sm font-medium">Action Items</p>
        <div className="mt-3 space-y-2">
          {checklist.map((item) => (
            <button
              key={item.id}
              onClick={() => !isReadOnly && toggleItem(item.id)}
              disabled={isReadOnly}
              className={`flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-colors ${
                completedItems.includes(item.id)
                  ? "border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950/30"
                  : "hover:bg-muted/30"
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {completedItems.includes(item.id) ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600 dark:text-green-400" />
              ) : (
                <Circle className="mt-0.5 h-5 w-5 flex-shrink-0 text-muted-foreground" />
              )}
              <div>
                <p
                  className={`text-sm font-medium ${
                    completedItems.includes(item.id)
                      ? "line-through opacity-60"
                      : ""
                  }`}
                >
                  {item.label}
                  {item.conditional && (
                    <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-normal text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                      Priority
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {item.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Documents needed */}
      <div>
        <p className="text-sm font-medium flex items-center gap-2">
          <FileText className="h-4 w-4 text-muted-foreground" />
          Documents You Will Need
        </p>
        <ul className="mt-2 space-y-1.5">
          {DOCUMENTS_NEEDED.map((doc) => (
            <li
              key={doc}
              className="flex items-center gap-2 text-sm text-muted-foreground"
            >
              <Circle className="h-3 w-3 flex-shrink-0" />
              {doc}
            </li>
          ))}
        </ul>
      </div>

      {/* CFPB Resources */}
      <div>
        <p className="text-sm font-medium flex items-center gap-2">
          <Building2 className="h-4 w-4 text-muted-foreground" />
          CFPB Mortgage Resources
        </p>
        <div className="mt-2 space-y-2">
          {CFPB_RESOURCES.map((resource) => (
            <a
              key={resource.url}
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors hover:bg-muted/50"
            >
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
              {resource.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
