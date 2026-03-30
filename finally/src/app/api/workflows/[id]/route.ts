import { auth } from "@/features/auth/lib/auth";
import {
  getWorkflow,
  updateWorkflowStep,
  completeWorkflow,
} from "@/features/workflows/lib/workflow-queries";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const workflow = await getWorkflow(id, session.user.id);

    if (!workflow) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    return Response.json(workflow);
  } catch (error) {
    console.error("Failed to fetch workflow:", error);
    return Response.json(
      { error: "Failed to fetch workflow" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const body = await req.json();
    const { stepData, currentStepIndex, status } = body;

    // Complete workflow
    if (status === "completed") {
      const workflow = await completeWorkflow(id, session.user.id);
      if (!workflow) {
        return Response.json({ error: "Not found" }, { status: 404 });
      }
      return Response.json(workflow);
    }

    // Update step data
    if (stepData && currentStepIndex != null) {
      const workflow = await updateWorkflowStep(
        id,
        session.user.id,
        currentStepIndex,
        stepData
      );
      if (!workflow) {
        return Response.json({ error: "Not found" }, { status: 404 });
      }
      return Response.json(workflow);
    }

    return Response.json(
      { error: "Must provide stepData + currentStepIndex, or status='completed'" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Failed to update workflow:", error);
    return Response.json(
      { error: "Failed to update workflow" },
      { status: 500 }
    );
  }
}
