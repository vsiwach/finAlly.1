import { auth } from "@/features/auth/lib/auth";
import { redirect } from "next/navigation";
import { getAccountsGroupedByInstitution } from "@/features/accounts/lib/plaid-link";
import { getItemsNeedingReauth } from "@/features/accounts/lib/plaid-reauth";
import { AccountsList } from "@/features/accounts/components/AccountsList";
import { ReauthBanner } from "@/features/accounts/components/ReauthBanner";
import { PlaidLinkButton } from "@/features/accounts/components/PlaidLinkButton";
import { Shield } from "lucide-react";

export default async function AccountsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [groups, reauthItems] = await Promise.all([
    getAccountsGroupedByInstitution(session.user.id),
    getItemsNeedingReauth(session.user.id),
  ]);

  return (
    <div className="col-span-full space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Connected Accounts
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your linked bank accounts and credit cards
          </p>
        </div>
        <PlaidLinkButton />
      </div>

      {/* Data access explanation */}
      <div className="flex items-start gap-3 rounded-lg border bg-muted/30 px-4 py-3">
        <Shield className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600 dark:text-green-400" />
        <p className="text-sm text-muted-foreground">
          FinAlly connects to your accounts read-only. We never move money or
          share your credentials. You can disconnect anytime.
        </p>
      </div>

      {/* Re-auth banner */}
      <ReauthBanner items={reauthItems} />

      {/* Accounts list */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <AccountsList groups={groups} />
      </div>
    </div>
  );
}
