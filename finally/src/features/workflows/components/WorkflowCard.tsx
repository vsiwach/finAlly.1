"use client";

import Link from "next/link";
import {
  Shield,
  CreditCard,
  Home,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import type { WorkflowDefinition, WorkflowInstance } from "../lib/types";

interface WorkflowCardProps {
  definition: WorkflowDefinition;
  instance?: WorkflowInstance;
}

const ICONS: Record<string, typeof Shield> = {
  Shield,
  CreditCard,
  Home,
};

export function WorkflowCard({ definition, instance }: WorkflowCardProps) {
  const Icon = ICONS[definition.icon] ?? Shield;
  const totalSteps = definition.steps.length;

  const status = instance?.status;
  const currentStep = instance?.currentStepIndex ?? 0;

  let statusBadge: React.ReactNode;
  let actionLabel: string;
  let href: string;

  if (!instance) {
    statusBadge = (
      <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
        Not Started
      </span>
    );
    actionLabel = "Start";
    href = `/dashboard/workflows/new?type=${definition.type}`;
  } else if (status === "completed") {
    statusBadge = (
      <span className="inline-flex items-center gap-1 rounded-full border border-green-200 bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700 dark:border-green-800 dark:bg-green-950/40 dark:text-green-300">
        <CheckCircle2 className="h-3 w-3" />
        Completed
        {instance.completedAt && (
          <span className="ml-1">
            {new Date(instance.completedAt).toLocaleDateString()}
          </span>
        )}
      </span>
    );
    actionLabel = "View";
    href = `/dashboard/workflows/${instance.id}`;
  } else {
    statusBadge = (
      <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/5 px-2.5 py-0.5 text-xs font-medium text-primary">
        Step {currentStep + 1} of {totalSteps}
      </span>
    );
    actionLabel = "Continue";
    href = `/dashboard/workflows/${instance.id}`;
  }

  return (
    <div className="flex flex-col rounded-xl border bg-card p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start gap-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 space-y-1">
          <h3 className="font-semibold">{definition.title}</h3>
          <p className="text-sm text-muted-foreground">
            {definition.description}
          </p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        {statusBadge}
        <Link
          href={href}
          className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          {actionLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
