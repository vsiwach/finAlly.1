import { auth } from "@/features/auth/lib/auth";
import { createLinkToken } from "@/features/accounts/lib/plaid-link";

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const linkToken = await createLinkToken(session.user.id);
    return Response.json({ link_token: linkToken });
  } catch (error) {
    console.error("Failed to create link token:", error);
    return Response.json(
      { error: "Failed to create link token" },
      { status: 500 }
    );
  }
}
