import { describe, it, expect } from "vitest";

describe("Workflow Queries", () => {
  it.todo("createWorkflow inserts and returns new instance");
  it.todo("getWorkflow returns instance for correct user");
  it.todo("getWorkflow returns null for wrong user");
  it.todo("getUserWorkflows returns all workflows ordered by updatedAt");
  it.todo("updateWorkflowStep merges stepData and updates index");
  it.todo("completeWorkflow sets status and completedAt");
});
