import { auth } from "@/features/auth/lib/auth";
import { scoreConnectedInstitutions } from "@/features/company-intel/lib/institution-scorer";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const scores = await scoreConnectedInstitutions(session.user.id);
    return Response.json(scores);
  } catch (error) {
    console.error("Failed to score institutions:", error);
    return Response.json(
      { error: "Failed to score institutions" },
      { status: 500 }
    );
  }
}
