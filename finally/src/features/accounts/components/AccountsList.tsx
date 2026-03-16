"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardAction,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Unlink } from "lucide-react";
import { formatCurrency } from "@/features/design-system/lib/formatters";
import { PlaidLinkButton } from "./PlaidLinkButton";

interface Account {
  id: string;
  name: string;
  officialName: string | null;
  type: string;
  subtype: string | null;
  mask: string | null;
  currentBalance: number | null;
  availableBalance: number | null;
  creditLimit: number | null;
}

interface InstitutionGroup {
  itemId: string;
  institutionName: string | null;
  institutionId: string | null;
  status: string;
  accounts: Account[];
}

interface AccountsListProps {
  groups: InstitutionGroup[];
}

export function AccountsList({ groups }: AccountsListProps) {
  const router = useRouter();
  const [disconnecting, setDisconnecting] = useState<string | null>(null);

  async function handleDisconnect(itemId: string) {
    if (!confirm("Disconnect this institution? All associated data will be deleted.")) {
      return;
    }

    setDisconnecting(itemId);
    try {
      const res = await fetch("/api/plaid/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId }),
      });

      if (!res.ok) throw new Error("Failed to disconnect");
      router.refresh();
    } catch (err) {
      console.error("Failed to disconnect:", err);
    } finally {
      setDisconnecting(null);
    }
  }

  if (groups.length === 0) {
    return (
      <div className="col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed p-12 text-center">
        <p className="mb-4 text-muted-foreground">
          No accounts connected yet
        </p>
        <PlaidLinkButton />
      </div>
    );
  }

  return (
    <>
      {groups.map((group) => (
        <Card key={group.itemId} className="col-span-full lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {group.institutionName ?? "Unknown Institution"}
              <Badge
                variant={
                  group.status === "active" ? "secondary" : "destructive"
                }
              >
                {group.status === "active" ? "Active" : "Needs Login"}
              </Badge>
            </CardTitle>
            <CardAction>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-destructive hover:bg-destructive/10"
                onClick={() => handleDisconnect(group.itemId)}
                disabled={disconnecting === group.itemId}
              >
                <Unlink className="h-3.5 w-3.5" />
                {disconnecting === group.itemId
                  ? "Disconnecting..."
                  : "Disconnect"}
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {group.accounts.map((account) => (
                <div
                  key={account.id}
                  className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2"
                >
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="text-sm font-medium">
                        {account.officialName ?? account.name}
                      </p>
                      {account.mask && (
                        <p className="text-xs text-muted-foreground">
                          ****{account.mask}
                        </p>
                      )}
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {account.subtype ?? account.type}
                    </Badge>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold">
                      {account.currentBalance !== null
                        ? formatCurrency(account.currentBalance)
                        : "--"}
                    </p>
                    {account.availableBalance !== null &&
                      account.availableBalance !== account.currentBalance && (
                        <p className="text-xs text-muted-foreground">
                          Available: {formatCurrency(account.availableBalance)}
                        </p>
                      )}
                    {account.creditLimit !== null && (
                      <p className="text-xs text-muted-foreground">
                        Limit: {formatCurrency(account.creditLimit)}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </>
  );
}
