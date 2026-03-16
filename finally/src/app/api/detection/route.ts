import { auth } from "@/features/auth/lib/auth";
import { getIssuesForUser, getIssueCounts } from "@/features/detection/lib/detection-queries";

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
