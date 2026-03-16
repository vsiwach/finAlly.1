import { auth } from "@/features/auth/lib/auth";
import { disconnectItem } from "@/features/accounts/lib/plaid-disconnect";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { itemId } = body;

    if (!itemId) {
      return Response.json({ error: "Missing itemId" }, { status: 400 });
    }

    const result = await disconnectItem(itemId, session.user.id);
    return Response.json(result);
  } catch (error) {
    if (error instanceof Error && error.message === "Item not found") {
      return Response.json({ error: "Item not found" }, { status: 404 });
    }
    console.error("Failed to disconnect item:", error);
    return Response.json(
      { error: "Failed to disconnect item" },
      { status: 500 }
    );
  }
}
