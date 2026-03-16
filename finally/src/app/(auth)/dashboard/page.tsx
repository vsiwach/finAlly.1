import { auth } from "@/features/auth/lib/auth";
import { HeartPulse, Landmark, Bell } from "lucide-react";
import { IssueBanner } from "@/features/detection/components/IssueBanner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrustBadge } from "@/features/design-system/components/trust-badge";

export default async function DashboardPage() {
  const session = await auth();
  const firstName = session?.user?.name?.split(" ")[0] ?? "there";

  return (
    <>
      {/* Welcome header - spans full grid */}
      <div className="col-span-full mb-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Welcome back, {firstName}
        </h1>
        <p className="mt-1 text-muted-foreground">
          Here is your financial advocacy dashboard.
        </p>
      </div>

      {/* Issue alerts banner */}
      <div className="col-span-full">
        <IssueBanner />
      </div>

      {/* Financial Checkup card */}
      <Card className="shadow-md transition-shadow hover:shadow-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="inline-flex rounded-lg bg-brand-100 p-2.5 dark:bg-brand-900/40">
              <HeartPulse className="h-5 w-5 text-brand-700 dark:text-brand-300" />
            </div>
            <Badge variant="secondary">Coming soon</Badge>
          </div>
          <CardTitle className="mt-3">Financial Checkup</CardTitle>
          <CardDescription>
            Assess your financial well-being using the CFPB-validated scale and
            get personalized insights.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex h-20 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            Take the checkup to see your score
          </div>
        </CardContent>
      </Card>

      {/* Connected Accounts card */}
      <Card className="shadow-md transition-shadow hover:shadow-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="inline-flex rounded-lg bg-brand-100 p-2.5 dark:bg-brand-900/40">
              <Landmark className="h-5 w-5 text-brand-700 dark:text-brand-300" />
            </div>
            <Badge variant="secondary">Coming soon</Badge>
          </div>
          <CardTitle className="mt-3">Connected Accounts</CardTitle>
          <CardDescription>
            Link your bank accounts to detect misbehavior patterns and get
            proactive alerts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex h-20 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            Connect accounts to get started
          </div>
        </CardContent>
      </Card>

      {/* Recent Alerts card */}
      <Card className="shadow-md transition-shadow hover:shadow-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="inline-flex rounded-lg bg-brand-100 p-2.5 dark:bg-brand-900/40">
              <Bell className="h-5 w-5 text-brand-700 dark:text-brand-300" />
            </div>
          </div>
          <CardTitle className="mt-3">Recent Alerts</CardTitle>
          <CardDescription>
            Notifications about your financial accounts and advocacy updates.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex h-20 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
            No alerts yet
          </div>
        </CardContent>
      </Card>

      {/* Trust signal */}
      <div className="col-span-full mt-4 flex flex-wrap justify-center gap-6">
        <TrustBadge variant="cfpb-powered" />
        <TrustBadge variant="encrypted" />
        <TrustBadge variant="data-control" />
      </div>
    </>
  );
}
