import { auth } from "@/features/auth/lib/auth";
import { getCompanyReportCard } from "@/features/company-intel/lib/report-card";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ name: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name } = await params;
    const companyName = decodeURIComponent(name);

    if (!companyName.trim()) {
      return Response.json({ error: "Company name required" }, { status: 400 });
    }

    const reportCard = await getCompanyReportCard(companyName);

    if (reportCard.totalComplaints === 0) {
      return Response.json(
        { error: "No complaints found for this company" },
        { status: 404 }
      );
    }

    return Response.json(reportCard);
  } catch (error) {
    console.error("Failed to get company report card:", error);
    return Response.json(
      { error: "Failed to get company report card" },
      { status: 500 }
    );
  }
}
