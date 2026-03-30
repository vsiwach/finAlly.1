import { auth } from "@/features/auth/lib/auth";
import { redirect } from "next/navigation";
import { getUserWorkflows } from "@/features/workflows/lib/workflow-queries";
import { WORKFLOW_LIST } from "@/features/workflows/lib/workflow-definitions";
import { WorkflowCard } from "@/features/workflows/components/WorkflowCard";
import type { WorkflowType, WorkflowInstance } from "@/features/workflows/lib/types";

export default async function WorkflowsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const instances = await getUserWorkflows(session.user.id);

  // Group instances by workflow type, most recent first
  const instancesByType: Record<string, WorkflowInstance[]> = {};
  for (const inst of instances) {
    if (!instancesByType[inst.type]) instancesByType[inst.type] = [];
    instancesByType[inst.type].push(inst);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Guided Workflows</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Navigate major financial decisions with personalized, step-by-step
          guidance.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {WORKFLOW_LIST.map((def) => {
          const typeInstances = instancesByType[def.type] ?? [];
          const latestInstance = typeInstances[0]; // Already sorted by updatedAt desc

          return (
            <div key={def.type} className="space-y-2">
              <WorkflowCard definition={def} instance={latestInstance} />
              {typeInstances.length > 1 && (
                <details className="text-sm">
                  <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
                    View {typeInstances.length - 1} older{" "}
                    {typeInstances.length - 1 === 1
                      ? "instance"
                      : "instances"}
                  </summary>
                  <div className="mt-2 space-y-1.5 pl-2">
                    {typeInstances.slice(1).map((inst) => (
                      <a
                        key={inst.id}
                        href={`/dashboard/workflows/${inst.id}`}
                        className="flex items-center justify-between rounded-md border px-3 py-2 text-xs hover:bg-muted/50"
                      >
                        <span>
                          Step {inst.currentStepIndex + 1} of{" "}
                          {def.steps.length}
                        </span>
                        <span
                          className={
                            inst.status === "completed"
                              ? "text-green-600 dark:text-green-400"
                              : "text-muted-foreground"
                          }
                        >
                          {inst.status === "completed"
                            ? "Completed"
                            : "In progress"}
                          {inst.updatedAt && (
                            <span className="ml-1">
                              {new Date(inst.updatedAt).toLocaleDateString()}
                            </span>
                          )}
                        </span>
                      </a>
                    ))}
                  </div>
                </details>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
