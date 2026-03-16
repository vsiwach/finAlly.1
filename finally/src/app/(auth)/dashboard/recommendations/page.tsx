import { auth } from "@/features/auth/lib/auth";
import { redirect } from "next/navigation";
import { RecommendationsPage } from "@/features/recommendations/components/RecommendationsPage";
import { Shield } from "lucide-react";

export default async function RecommendationsRoute() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <div className="col-span-full space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Recommendations
          </h1>
          <p className="text-sm text-muted-foreground">
            Financial products ranked by how well companies treat consumers
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-green-700 dark:text-green-300">
          <Shield className="h-4 w-4" />
          <span>Advocacy-ranked</span>
        </div>
      </div>

      <RecommendationsPage />
    </div>
  );
}
