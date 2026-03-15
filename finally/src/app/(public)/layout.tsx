import { AppShell } from "@/features/design-system/components/app-shell";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell showSignIn>{children}</AppShell>;
}
