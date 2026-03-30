import { auth } from "@/features/auth/lib/auth";
import { redirect } from "next/navigation";
import { createWorkflow } from "@/features/workflows/lib/workflow-queries";
import type { WorkflowType } from "@/features/workflows/lib/types";

const VALID_TYPES: WorkflowType[] = ["dispute", "credit_card", "mortgage"];

interface Props {
  searchParams: Promise<{
    type?: string;
    issueId?: string;
    fromFeature?: string;
  }>;
}

export default async function NewWorkflowPage({ searchParams }: Props) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const params = await searchParams;
  const type = params.type as WorkflowType | undefined;

  if (!type || !VALID_TYPES.includes(type)) {
    redirect("/dashboard/workflows");
  }

  // Build metadata from query params
  const metadata: Record<string, unknown> = {};
  if (params.issueId) metadata.issueId = params.issueId;
  if (params.fromFeature) metadata.fromFeature = params.fromFeature;

  const workflow = await createWorkflow(session.user.id, type, metadata);

  redirect(`/dashboard/workflows/${workflow.id}`);
}
