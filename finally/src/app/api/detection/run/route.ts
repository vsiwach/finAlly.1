import { auth } from "@/features/auth/lib/auth";
import { runDetection } from "@/features/detection/lib/detection-engine";

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const issues = await runDetection(session.user.id);

    return Response.json({ issues, scannedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Detection run failed:", error);
    return Response.json(
      { error: "Detection run failed" },
      { status: 500 }
    );
  }
}
