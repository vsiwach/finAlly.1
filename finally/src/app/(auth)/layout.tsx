import { redirect } from "next/navigation";
import { auth } from "@/features/auth/lib/auth";
import { AppShell } from "@/features/design-system/components/app-shell";
import { DashboardLayout } from "@/features/design-system/components/dashboard-layout";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <AppShell
      user={{
        name: session.user.name,
        image: session.user.image,
      }}
    >
      <DashboardLayout>{children}</DashboardLayout>
    </AppShell>
  );
}
