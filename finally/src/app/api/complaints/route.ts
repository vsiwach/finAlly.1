import { auth } from "@/features/auth/lib/auth";
import {
  createComplaintFromIssue,
  getComplaintsForUser,
} from "@/features/complaints/lib/complaint-queries";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { issueId } = await req.json();
    if (!issueId) {
      return Response.json(
        { error: "issueId is required" },
        { status: 400 }
      );
    }

    const result = await createComplaintFromIssue(session.user.id, issueId);
    return Response.json(result, { status: 201 });
  } catch (error) {
    console.error("Failed to create complaint:", error);
    return Response.json(
      { error: "Failed to create complaint" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const complaints = await getComplaintsForUser(session.user.id);
    return Response.json({ complaints });
  } catch (error) {
    console.error("Failed to fetch complaints:", error);
    return Response.json(
      { error: "Failed to fetch complaints" },
      { status: 500 }
    );
  }
}
