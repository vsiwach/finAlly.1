import crypto from "crypto";
import { db } from "@/shared/db";
import { detectedIssues } from "@/shared/db/schema/detection";
import { eq, and, desc, sql, count } from "drizzle-orm";
import type { DetectedIssue, IssueStatus } from "./types";

/**
 * Generate a fingerprint for deduplication: hash of type + sorted evidence transaction IDs.
 */
export function generateFingerprint(
  type: string,
  evidenceTransactionIds: string[]
): string {
  const sorted = [...evidenceTransactionIds].sort();
  const payload = JSON.stringify({ type, ids: sorted });
  return crypto.createHash("sha256").update(payload).digest("hex");
}

export interface GetIssuesOptions {
  status?: string;
  severity?: string;
  type?: string;
  limit?: number;
  offset?: number;
}

/**
 * Get detected issues for a user with optional filters.
 */
export async function getIssuesForUser(
  userId: string,
  opts: GetIssuesOptions = {}
) {
  const { status, severity, type, limit = 50, offset = 0 } = opts;

  const conditions = [eq(detectedIssues.userId, userId)];

  if (status) {
    conditions.push(eq(detectedIssues.status, status));
  }
  if (severity) {
    conditions.push(eq(detectedIssues.severity, severity));
  }
  if (type) {
    conditions.push(eq(detectedIssues.type, type));
  }

  const rows = await db
    .select()
    .from(detectedIssues)
    .where(and(...conditions))
    .orderBy(desc(detectedIssues.detectedAt))
    .limit(limit)
    .offset(offset);

  return rows;
}

/**
 * Persist new issues with ON CONFLICT DO NOTHING on fingerprint.
 */
export async function persistNewIssues(
  userId: string,
  issues: DetectedIssue[]
) {
  if (issues.length === 0) return;

  const rows = issues.map((issue) => ({
    userId,
    type: issue.type,
    severity: issue.severity,
    status: "new" as const,
    title: issue.title,
    description: issue.description,
    evidence: issue.evidence,
    estimatedImpact: issue.estimatedImpact,
    regulation: issue.regulation ?? null,
    institutionName: issue.institutionName,
    fingerprint: generateFingerprint(
      issue.type,
      issue.evidence.map((e) => e.transactionId)
    ),
    detectedAt: issue.detectedAt,
  }));

  await db
    .insert(detectedIssues)
    .values(rows)
    .onConflictDoNothing({ target: detectedIssues.fingerprint });
}

/**
 * Update issue status with auth check (userId must match).
 */
export async function updateIssueStatus(
  issueId: string,
  userId: string,
  status: IssueStatus
) {
  const updateData: Record<string, unknown> = { status };

  if (status === "viewed") {
    updateData.viewedAt = new Date();
  }

  return db
    .update(detectedIssues)
    .set(updateData)
    .where(
      and(eq(detectedIssues.id, issueId), eq(detectedIssues.userId, userId))
    );
}

/**
 * Get issue counts grouped by severity + new count.
 */
export async function getIssueCounts(userId: string) {
  const [totalResult] = await db
    .select({ value: count() })
    .from(detectedIssues)
    .where(eq(detectedIssues.userId, userId));

  const [newResult] = await db
    .select({ value: count() })
    .from(detectedIssues)
    .where(
      and(
        eq(detectedIssues.userId, userId),
        eq(detectedIssues.status, "new")
      )
    );

  const severityCounts = await db
    .select({
      severity: detectedIssues.severity,
      count: count(),
    })
    .from(detectedIssues)
    .where(eq(detectedIssues.userId, userId))
    .groupBy(detectedIssues.severity);

  const bySeverity = Object.fromEntries(
    severityCounts.map((r) => [r.severity, r.count])
  );

  return {
    total: totalResult?.value ?? 0,
    new: newResult?.value ?? 0,
    high: bySeverity.high ?? 0,
    medium: bySeverity.medium ?? 0,
    low: bySeverity.low ?? 0,
  };
}
