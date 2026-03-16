import { auth } from "@/features/auth/lib/auth";
import { createUpdateLinkToken } from "@/features/accounts/lib/plaid-reauth";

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

    const linkToken = await createUpdateLinkToken(itemId, session.user.id);
    return Response.json({ link_token: linkToken });
  } catch (error) {
    if (error instanceof Error && error.message === "Item not found") {
      return Response.json({ error: "Item not found" }, { status: 404 });
    }
    console.error("Failed to create reauth link token:", error);
    return Response.json(
      { error: "Failed to create reauth link token" },
      { status: 500 }
    );
  }
}
