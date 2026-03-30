export type WorkflowType = "dispute" | "credit_card" | "mortgage";

export type WorkflowStatus = "in_progress" | "completed" | "abandoned";

export interface StepDefinition {
  id: string;
  name: string;
  description: string;
  required: boolean;
  cfpbArticleUrl?: string;
  tipText?: string;
  component: string;
}

export interface WorkflowDefinition {
  type: WorkflowType;
  title: string;
  description: string;
  icon: string;
  steps: StepDefinition[];
}

export interface WorkflowInstance {
  id: string;
  userId: string;
  type: WorkflowType;
  status: WorkflowStatus;
  currentStepIndex: number;
  stepData: Record<string, unknown>;
  metadata: Record<string, unknown>;
  createdAt: Date | null;
  updatedAt: Date | null;
  completedAt: Date | null;
}

export interface StepComponentProps {
  stepDef: StepDefinition;
  stepData: Record<string, unknown>;
  onStepDataChange: (data: Record<string, unknown>) => void;
  workflowMetadata: Record<string, unknown>;
  isReadOnly: boolean;
}
