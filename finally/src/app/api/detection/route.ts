import { auth } from "@/features/auth/lib/auth";
import { getIssuesForUser, getIssueCounts, updateIssueStatus } from "@/features/detection/lib/detection-queries";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(req.url);
    const status = url.searchParams.get("status") ?? undefined;
    const severity = url.searchParams.get("severity") ?? undefined;
    const type = url.searchParams.get("type") ?? undefined;
    const limit = parseInt(url.searchParams.get("limit") ?? "50", 10);
    const offset = parseInt(url.searchParams.get("offset") ?? "0", 10);
    const includeCounts = url.searchParams.get("counts") === "true";

    const issues = await getIssuesForUser(session.user.id, {
      status,
      severity,
      type,
      limit,
      offset,
    });

    if (includeCounts) {
      const counts = await getIssueCounts(session.user.id);
      return Response.json({ issues, counts });
    }

    return Response.json({ issues });
  } catch (error) {
    console.error("Failed to fetch detected issues:", error);
    return Response.json(
      { error: "Failed to fetch detected issues" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { issueId, status } = body;

    if (!issueId || !status) {
      return Response.json(
        { error: "issueId and status are required" },
        { status: 400 }
      );
    }

    const validStatuses = ["new", "viewed", "dismissed", "resolved"];
    if (!validStatuses.includes(status)) {
      return Response.json(
        { error: `Invalid status. Must be one of: ${validStatuses.join(", ")}` },
        { status: 400 }
      );
    }

    await updateIssueStatus(issueId, session.user.id, status);
    return Response.json({ success: true });
  } catch (error) {
    console.error("Failed to update issue status:", error);
    return Response.json(
      { error: "Failed to update issue status" },
      { status: 500 }
    );
  }
}
