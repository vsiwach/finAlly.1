"use client";

import { Check } from "lucide-react";
import type { StepDefinition } from "../lib/types";

interface WorkflowStepperProps {
  steps: StepDefinition[];
  currentIndex: number;
  completedSteps: Set<number>;
}

export function WorkflowStepper({
  steps,
  currentIndex,
  completedSteps,
}: WorkflowStepperProps) {
  return (
    <div className="w-full">
      {/* Mobile: compact view */}
      <div className="flex items-center justify-between sm:hidden">
        <span className="text-sm font-medium text-muted-foreground">
          Step {currentIndex + 1} of {steps.length}
        </span>
        <span className="text-sm font-semibold">
          {steps[currentIndex]?.name}
        </span>
      </div>

      {/* Desktop: full stepper bar */}
      <nav aria-label="Workflow steps" className="hidden sm:block">
        <ol className="flex items-center">
          {steps.map((step, index) => {
            const isCompleted = completedSteps.has(index);
            const isCurrent = index === currentIndex;
            const isFuture = !isCompleted && !isCurrent;

            return (
              <li
                key={step.id}
                className="flex flex-1 items-center last:flex-none"
              >
                <div className="flex flex-col items-center gap-1.5">
                  {/* Step circle */}
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-colors ${
                      isCompleted
                        ? "bg-primary text-primary-foreground"
                        : isCurrent
                          ? "border-2 border-primary text-primary"
                          : "border border-border text-muted-foreground"
                    }`}
                  >
                    {isCompleted ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      index + 1
                    )}
                  </div>
                  {/* Step name */}
                  <span
                    className={`text-xs font-medium ${
                      isCurrent
                        ? "text-primary"
                        : isFuture
                          ? "text-muted-foreground"
                          : "text-foreground"
                    }`}
                  >
                    {step.name}
                  </span>
                </div>

                {/* Connector line */}
                {index < steps.length - 1 && (
                  <div
                    className={`mx-2 mb-5 h-0.5 flex-1 ${
                      completedSteps.has(index)
                        ? "bg-primary"
                        : "bg-border"
                    }`}
                  />
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
