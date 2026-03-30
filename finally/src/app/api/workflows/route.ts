import { auth } from "@/features/auth/lib/auth";
import {
  createWorkflow,
  getUserWorkflows,
} from "@/features/workflows/lib/workflow-queries";
import type { WorkflowType } from "@/features/workflows/lib/types";

const VALID_TYPES: WorkflowType[] = ["dispute", "credit_card", "mortgage"];

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const workflows = await getUserWorkflows(session.user.id);
    return Response.json({ workflows });
  } catch (error) {
    console.error("Failed to fetch workflows:", error);
    return Response.json(
      { error: "Failed to fetch workflows" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { type, metadata } = body;

    if (!type || !VALID_TYPES.includes(type)) {
      return Response.json(
        { error: "Invalid workflow type. Must be one of: dispute, credit_card, mortgage" },
        { status: 400 }
      );
    }

    const workflow = await createWorkflow(
      session.user.id,
      type as WorkflowType,
      metadata
    );
    return Response.json(workflow, { status: 201 });
  } catch (error) {
    console.error("Failed to create workflow:", error);
    return Response.json(
      { error: "Failed to create workflow" },
      { status: 500 }
    );
  }
}
