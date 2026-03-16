"use client";

import { AlertTriangle } from "lucide-react";
import { PlaidLinkButton } from "./PlaidLinkButton";

interface ReauthItem {
  id: string;
  institutionName: string | null;
}

interface ReauthBannerProps {
  items: ReauthItem[];
}

export function ReauthBanner({ items }: ReauthBannerProps) {
  if (items.length === 0) return null;

  return (
    <div className="col-span-full space-y-3">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex items-center justify-between rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 dark:border-amber-700 dark:bg-amber-950/30"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            <div>
              <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                {item.institutionName ?? "Unknown Institution"} needs
                re-authentication
              </p>
              <p className="text-xs text-amber-700 dark:text-amber-300">
                Your bank connection has expired. Re-authenticate to continue
                syncing data.
              </p>
            </div>
          </div>
          <PlaidLinkButton
            itemId={item.id}
            variant="outline"
          />
        </div>
      ))}
    </div>
  );
}
