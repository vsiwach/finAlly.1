import { auth } from "@/features/auth/lib/auth";
import { redirect } from "next/navigation";
import { IssuesDashboard } from "@/features/detection/components/IssuesDashboard";
import { AlertTriangle } from "lucide-react";

export default async function IssuesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <div className="col-span-full space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Detected Issues
          </h1>
          <p className="text-sm text-muted-foreground">
            Potential problems found in your accounts, sorted by severity
          </p>
        </div>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-3 rounded-lg border bg-muted/30 px-4 py-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
        <p className="text-sm text-muted-foreground">
          FinAlly scans your transactions for excessive fees, unfavorable rates,
          suspicious patterns, and potential compliance concerns. These are
          informational findings -- not legal or financial advice.
        </p>
      </div>

      <IssuesDashboard />
    </div>
  );
}
