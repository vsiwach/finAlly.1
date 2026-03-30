"use client";

import type { ComponentType } from "react";
import { WorkflowWizard } from "@/features/workflows/components/WorkflowWizard";
import type {
  WorkflowDefinition,
  WorkflowInstance,
  StepComponentProps,
} from "@/features/workflows/lib/types";

// Dispute step components
import { SelectCharge } from "@/features/workflows/components/DisputeSteps/SelectCharge";
import { GatherEvidence } from "@/features/workflows/components/DisputeSteps/GatherEvidence";
import { ReviewCase } from "@/features/workflows/components/DisputeSteps/ReviewCase";
import { FileAction } from "@/features/workflows/components/DisputeSteps/FileAction";

// Credit card step components
import { AssessNeeds } from "@/features/workflows/components/CreditCardSteps/AssessNeeds";
import { SetPreferences } from "@/features/workflows/components/CreditCardSteps/SetPreferences";
import { CompareCards } from "@/features/workflows/components/CreditCardSteps/CompareCards";
import { ReviewSelection } from "@/features/workflows/components/CreditCardSteps/ReviewSelection";

// Mortgage step components
import { AssessReadiness } from "@/features/workflows/components/MortgageSteps/AssessReadiness";
import { ExploreMarket } from "@/features/workflows/components/MortgageSteps/ExploreMarket";
import { ReviewProfile } from "@/features/workflows/components/MortgageSteps/ReviewProfile";
import { NextSteps } from "@/features/workflows/components/MortgageSteps/NextSteps";

/**
 * Map step definition component names to actual React components.
 * The component field in StepDefinition maps to these keys.
 */
const STEP_COMPONENTS: Record<string, ComponentType<StepComponentProps>> = {
  // Dispute
  SelectCharge,
  GatherEvidence,
  ReviewCase,
  TakeAction: FileAction,

  // Credit Card
  AssessNeeds,
  SetPreferences,
  CompareCards,
  ReviewSelection,

  // Mortgage
  AssessReadiness,
  ExploreMarket,
  ReviewProfile,
  NextSteps,
};

interface WorkflowInstanceClientProps {
  workflowId: string;
  definition: WorkflowDefinition;
  initialData: WorkflowInstance;
  preFillData: Record<string, unknown>;
  isReadOnly: boolean;
}

export function WorkflowInstanceClient({
  workflowId,
  definition,
  initialData,
  preFillData,
  isReadOnly,
}: WorkflowInstanceClientProps) {
  // Merge pre-fill data into initialData's metadata for step components to use
  const mergedData: WorkflowInstance = {
    ...initialData,
    metadata: {
      ...initialData.metadata,
      ...preFillData,
      workflowId,
    },
  };

  return (
    <WorkflowWizard
      workflowId={workflowId}
      definition={definition}
      initialData={mergedData}
      stepComponents={STEP_COMPONENTS}
      isReadOnly={isReadOnly}
    />
  );
}
