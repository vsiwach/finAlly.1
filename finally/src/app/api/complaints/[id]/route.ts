import { auth } from "@/features/auth/lib/auth";
import {
  getComplaint,
  updateComplaint,
} from "@/features/complaints/lib/complaint-queries";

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
    const complaint = await getComplaint(id, session.user.id);

    if (!complaint) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    return Response.json(complaint);
  } catch (error) {
    console.error("Failed to fetch complaint:", error);
    return Response.json(
      { error: "Failed to fetch complaint" },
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
    const data = await req.json();

    // Validate allowed fields
    const allowed = [
      "narrative",
      "status",
      "suggestedResolution",
      "product",
      "subProduct",
      "issueCategory",
    ];
    const filtered = Object.fromEntries(
      Object.entries(data).filter(([key]) => allowed.includes(key))
    );

    if (Object.keys(filtered).length === 0) {
      return Response.json(
        { error: "No valid fields to update" },
        { status: 400 }
      );
    }

    await updateComplaint(id, session.user.id, filtered);
    return Response.json({ success: true });
  } catch (error) {
    console.error("Failed to update complaint:", error);
    return Response.json(
      { error: "Failed to update complaint" },
      { status: 500 }
    );
  }
}
