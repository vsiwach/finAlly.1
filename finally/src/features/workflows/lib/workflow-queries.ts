import { db } from "@/shared/db";
import { workflows } from "@/shared/db/schema/workflows";
import { eq, and, desc, sql } from "drizzle-orm";
import type { WorkflowType, WorkflowInstance } from "./types";

export async function createWorkflow(
  userId: string,
  type: WorkflowType,
  metadata?: Record<string, unknown>
): Promise<WorkflowInstance> {
  const [row] = await db
    .insert(workflows)
    .values({
      userId,
      type,
      metadata: metadata ?? {},
    })
    .returning();

  return mapRowToInstance(row);
}

export async function getWorkflow(
  id: string,
  userId: string
): Promise<WorkflowInstance | null> {
  const [row] = await db
    .select()
    .from(workflows)
    .where(and(eq(workflows.id, id), eq(workflows.userId, userId)))
    .limit(1);

  return row ? mapRowToInstance(row) : null;
}

export async function getUserWorkflows(
  userId: string
): Promise<WorkflowInstance[]> {
  const rows = await db
    .select()
    .from(workflows)
    .where(eq(workflows.userId, userId))
    .orderBy(desc(workflows.updatedAt));

  return rows.map(mapRowToInstance);
}

export async function updateWorkflowStep(
  id: string,
  userId: string,
  stepIndex: number,
  stepData: Record<string, unknown>
): Promise<WorkflowInstance | null> {
  const [row] = await db
    .update(workflows)
    .set({
      currentStepIndex: stepIndex,
      stepData: sql`${workflows.stepData} || ${JSON.stringify(stepData)}::jsonb`,
      updatedAt: new Date(),
    })
    .where(and(eq(workflows.id, id), eq(workflows.userId, userId)))
    .returning();

  return row ? mapRowToInstance(row) : null;
}

export async function completeWorkflow(
  id: string,
  userId: string
): Promise<WorkflowInstance | null> {
  const [row] = await db
    .update(workflows)
    .set({
      status: "completed",
      completedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(and(eq(workflows.id, id), eq(workflows.userId, userId)))
    .returning();

  return row ? mapRowToInstance(row) : null;
}

function mapRowToInstance(row: typeof workflows.$inferSelect): WorkflowInstance {
  return {
    id: row.id,
    userId: row.userId,
    type: row.type as WorkflowInstance["type"],
    status: row.status as WorkflowInstance["status"],
    currentStepIndex: row.currentStepIndex,
    stepData: (row.stepData ?? {}) as Record<string, unknown>,
    metadata: (row.metadata ?? {}) as Record<string, unknown>,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    completedAt: row.completedAt,
  };
}
