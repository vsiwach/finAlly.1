import { auth } from "@/features/auth/lib/auth";
import { redirect, notFound } from "next/navigation";
import { getWorkflow } from "@/features/workflows/lib/workflow-queries";
import { getWorkflowDefinition } from "@/features/workflows/lib/workflow-definitions";
import {
  getDisputePreFillData,
  getCreditCardPreFillData,
  getMortgagePreFillData,
} from "@/features/workflows/lib/workflow-helpers";
import type { WorkflowType } from "@/features/workflows/lib/types";
import { WorkflowInstanceClient } from "./client";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function WorkflowInstancePage({ params }: Props) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { id } = await params;
  const workflow = await getWorkflow(id, session.user.id);
  if (!workflow) notFound();

  const definition = getWorkflowDefinition(workflow.type as WorkflowType);

  // Fetch pre-fill data based on workflow type
  let preFillData: Record<string, unknown> = {};
  try {
    switch (workflow.type) {
      case "dispute":
        preFillData = await getDisputePreFillData(
          session.user.id,
          workflow.metadata.issueId as string | undefined
        );
        break;
      case "credit_card":
        preFillData = await getCreditCardPreFillData(session.user.id);
        break;
      case "mortgage":
        preFillData = await getMortgagePreFillData(session.user.id);
        break;
    }
  } catch {
    // Pre-fill data is optional
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">{definition.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {definition.description}
        </p>
      </div>

      <WorkflowInstanceClient
        workflowId={workflow.id}
        definition={definition}
        initialData={workflow}
        preFillData={preFillData}
        isReadOnly={workflow.status === "completed"}
      />
    </div>
  );
}
