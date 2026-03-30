"use client";

import { useState, useEffect, useCallback, type ComponentType } from "react";
import { Loader2 } from "lucide-react";
import { WorkflowStepper } from "./WorkflowStepper";
import { StepTip } from "./StepTip";
import { WorkflowSummary } from "./WorkflowSummary";
import { ContextualHelp } from "./ContextualHelp";
import type {
  StepDefinition,
  WorkflowDefinition,
  WorkflowInstance,
  StepComponentProps,
} from "../lib/types";

/** Returns a Set of step indexes that have data saved. */
function getCompletedSteps(
  stepData: Record<string, unknown>,
  steps: StepDefinition[]
): Set<number> {
  const completed = new Set<number>();
  steps.forEach((step, index) => {
    if (stepData[step.id] != null) {
      completed.add(index);
    }
  });
  return completed;
}

interface WorkflowWizardProps {
  workflowId: string;
  definition: WorkflowDefinition;
  initialData: WorkflowInstance;
  stepComponents: Record<string, ComponentType<StepComponentProps>>;
  isReadOnly?: boolean;
}

export function WorkflowWizard({
  workflowId,
  definition,
  initialData,
  stepComponents,
  isReadOnly = false,
}: WorkflowWizardProps) {
  const [currentStepIndex, setCurrentStepIndex] = useState(
    initialData.currentStepIndex
  );
  const [stepData, setStepData] = useState<Record<string, unknown>>(
    initialData.stepData
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isCompleted, setIsCompleted] = useState(
    initialData.status === "completed"
  );
  const [isDirty, setIsDirty] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const steps = definition.steps;
  const currentStep = steps[currentStepIndex];
  const currentStepData = (stepData[currentStep?.id] ?? {}) as Record<
    string,
    unknown
  >;
  const completedSteps = getCompletedSteps(stepData, steps);
  const isLastStep = currentStepIndex === steps.length - 1;

  // Warn on unsaved changes
  useEffect(() => {
    if (!isDirty) return;

    function handleBeforeUnload(e: BeforeUnloadEvent) {
      e.preventDefault();
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const handleStepDataChange = useCallback(
    (data: Record<string, unknown>) => {
      setStepData((prev) => ({
        ...prev,
        [currentStep.id]: data,
      }));
      setIsDirty(true);
    },
    [currentStep?.id]
  );

  async function saveStep(nextIndex: number) {
    setIsSaving(true);
    setSaveError(null);

    try {
      const res = await fetch(`/api/workflows/${workflowId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stepData: { [currentStep.id]: stepData[currentStep.id] },
          currentStepIndex: nextIndex,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Failed to save");
      }

      setIsDirty(false);
      return true;
    } catch (error) {
      setSaveError(
        error instanceof Error ? error.message : "Failed to save progress"
      );
      return false;
    } finally {
      setIsSaving(false);
    }
  }

  async function handleNext() {
    if (isLastStep) {
      // Complete the workflow
      setIsSaving(true);
      setSaveError(null);

      try {
        // Save current step data first
        await fetch(`/api/workflows/${workflowId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stepData: { [currentStep.id]: stepData[currentStep.id] },
            currentStepIndex: currentStepIndex,
          }),
        });

        // Then mark complete
        const res = await fetch(`/api/workflows/${workflowId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "completed" }),
        });

        if (!res.ok) throw new Error("Failed to complete workflow");

        setIsCompleted(true);
        setIsDirty(false);
      } catch (error) {
        setSaveError(
          error instanceof Error ? error.message : "Failed to complete workflow"
        );
      } finally {
        setIsSaving(false);
      }
      return;
    }

    const nextIndex = currentStepIndex + 1;
    const saved = await saveStep(nextIndex);
    if (saved) {
      setCurrentStepIndex(nextIndex);
    }
  }

  function handleBack() {
    if (currentStepIndex > 0) {
      setCurrentStepIndex(currentStepIndex - 1);
    }
  }

  // Show summary if completed
  if (isCompleted) {
    return (
      <WorkflowSummary
        definition={definition}
        instance={{ ...initialData, stepData, status: "completed" }}
        workflowType={definition.type}
      />
    );
  }

  const StepComponent = currentStep
    ? stepComponents[currentStep.component]
    : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Stepper */}
      <WorkflowStepper
        steps={steps}
        currentIndex={currentStepIndex}
        completedSteps={completedSteps}
      />

      {/* Step content */}
      <div className="rounded-xl border bg-card p-6">
        <div className="mb-4">
          <h2 className="text-lg font-semibold">{currentStep?.name}</h2>
          <p className="text-sm text-muted-foreground">
            {currentStep?.description}
          </p>
        </div>

        {StepComponent ? (
          <StepComponent
            stepDef={currentStep}
            stepData={currentStepData}
            onStepDataChange={handleStepDataChange}
            workflowMetadata={initialData.metadata}
            isReadOnly={isReadOnly}
          />
        ) : (
          <div className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
            Step component &quot;{currentStep?.component}&quot; not yet
            implemented.
          </div>
        )}
      </div>

      {/* Step tip */}
      {currentStep?.tipText && (
        <StepTip
          tipText={currentStep.tipText}
          cfpbArticleUrl={currentStep.cfpbArticleUrl}
          onAskHelp={() => setIsHelpOpen(true)}
        />
      )}

      {/* Contextual help slide-over */}
      <ContextualHelp
        open={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        workflowType={definition.type}
        stepName={currentStep?.name ?? ""}
        stepData={currentStepData}
      />

      {/* Error message */}
      {saveError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-200">
          {saveError}
        </div>
      )}

      {/* Navigation */}
      {!isReadOnly && (
        <div className="flex items-center justify-between">
          <button
            onClick={handleBack}
            disabled={currentStepIndex === 0}
            className="rounded-md border px-4 py-2 text-sm font-medium disabled:opacity-40"
          >
            Back
          </button>

          <div className="flex items-center gap-2">
            {!currentStep?.required && (
              <button
                onClick={handleNext}
                disabled={isSaving}
                className="rounded-md border px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                Skip
              </button>
            )}
            <button
              onClick={handleNext}
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isLastStep ? "Complete" : "Next"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
