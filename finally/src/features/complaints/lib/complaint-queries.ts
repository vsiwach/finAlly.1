import { db } from "@/shared/db";
import { complaints } from "@/shared/db/schema/complaints";
import { detectedIssues } from "@/shared/db/schema/detection";
import { eq, and, desc } from "drizzle-orm";
import { ISSUE_TO_CFPB_PRODUCT } from "./types";
import type { ComplaintStatus, StatusHistoryEntry } from "./types";
import type { IssueType } from "@/features/detection/lib/types";

/**
 * Create a complaint record from a detected issue.
 * Fetches the issue, maps its type to a CFPB product, and inserts complaint.
 */
export async function createComplaintFromIssue(
  userId: string,
  issueId: string
): Promise<{ id: string }> {
  // Fetch the detected issue and verify ownership
  const issues = await db
    .select()
    .from(detectedIssues)
    .where(and(eq(detectedIssues.id, issueId), eq(detectedIssues.userId, userId)));

  const issue = issues[0];
  if (!issue) {
    throw new Error("Issue not found or not owned by user");
  }

  const product =
    ISSUE_TO_CFPB_PRODUCT[issue.type as IssueType] ?? "Checking or savings account";

  const result = await db
    .insert(complaints)
    .values({
      userId,
      issueId,
      companyName: issue.institutionName ?? "Unknown",
      product,
      narrative: "",
      evidence: issue.evidence,
      regulation: issue.regulation,
      estimatedImpact: issue.estimatedImpact,
      status: "drafting",
      statusHistory: [
        { status: "drafting", date: new Date().toISOString() },
      ],
    })
    .returning({ id: complaints.id });

  return { id: result[0].id };
}

/**
 * Get all complaints for a user, ordered by most recent first.
 */
export async function getComplaintsForUser(userId: string) {
  return db
    .select()
    .from(complaints)
    .where(eq(complaints.userId, userId))
    .orderBy(desc(complaints.createdAt));
}

/**
 * Get a single complaint, verifying user ownership.
 */
export async function getComplaint(complaintId: string, userId: string) {
  const results = await db
    .select()
    .from(complaints)
    .where(
      and(eq(complaints.id, complaintId), eq(complaints.userId, userId))
    );
  return results[0] ?? null;
}

/**
 * Update complaint fields. If status changes, append to statusHistory.
 */
export async function updateComplaint(
  complaintId: string,
  userId: string,
  data: Partial<{
    narrative: string;
    status: ComplaintStatus;
    suggestedResolution: string;
    product: string;
    subProduct: string;
    issueCategory: string;
  }>
) {
  const updateData: Record<string, unknown> = {
    ...data,
    updatedAt: new Date(),
  };

  // If status is changing, we need to append to statusHistory
  if (data.status) {
    // Fetch current complaint to get existing statusHistory
    const current = await getComplaint(complaintId, userId);
    if (current) {
      const history = (current.statusHistory as StatusHistoryEntry[]) ?? [];
      const newEntry: StatusHistoryEntry = {
        status: data.status,
        date: new Date().toISOString(),
      };
      updateData.statusHistory = [...history, newEntry];

      if (data.status === "submitted") {
        updateData.submittedAt = new Date();
      }
    }
  }

  return db
    .update(complaints)
    .set(updateData)
    .where(
      and(eq(complaints.id, complaintId), eq(complaints.userId, userId))
    );
}
