import { auth } from "@/features/auth/lib/auth";
import { exchangePublicToken } from "@/features/accounts/lib/plaid-link";

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { public_token, institution } = body;

    if (!public_token || !institution?.institution_id) {
      return Response.json(
        { error: "Missing public_token or institution" },
        { status: 400 }
      );
    }

    await exchangePublicToken(public_token, institution, session.user.id);
    return Response.json({ success: true });
  } catch (error) {
    console.error("Failed to exchange token:", error);
    return Response.json(
      { error: "Failed to exchange token" },
      { status: 500 }
    );
  }
}
