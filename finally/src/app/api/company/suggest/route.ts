import { auth } from "@/features/auth/lib/auth";
import { suggestCompany } from "@/shared/lib/cfpb-client";

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q");

    if (!q || !q.trim()) {
      return Response.json(
        { error: "Query parameter 'q' is required" },
        { status: 400 }
      );
    }

    const suggestions = await suggestCompany(q.trim());
    return Response.json(suggestions);
  } catch (error) {
    console.error("Failed to suggest company:", error);
    return Response.json(
      { error: "Failed to suggest company" },
      { status: 500 }
    );
  }
}
