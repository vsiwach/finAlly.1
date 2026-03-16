"use client";

import { useCallback, useEffect, useState } from "react";
import { usePlaidLink } from "react-plaid-link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Landmark, RefreshCw } from "lucide-react";

interface PlaidLinkButtonProps {
  /** If provided, opens Plaid Link in update mode for re-authentication */
  itemId?: string;
  /** Optional label override */
  label?: string;
  /** Optional variant */
  variant?: "default" | "outline" | "secondary";
}

export function PlaidLinkButton({
  itemId,
  label,
  variant = "default",
}: PlaidLinkButtonProps) {
  const router = useRouter();
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function fetchToken() {
      setLoading(true);
      try {
        const endpoint = itemId
          ? "/api/plaid/reauth"
          : "/api/plaid/link-token";
        const body = itemId ? JSON.stringify({ itemId }) : undefined;

        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          ...(body ? { body } : {}),
        });

        if (!res.ok) throw new Error("Failed to get link token");
        const data = await res.json();
        setLinkToken(data.link_token);
      } catch (err) {
        console.error("Failed to fetch link token:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchToken();
  }, [itemId]);

  const onSuccess = useCallback(
    async (publicToken: string, metadata: { institution: { institution_id: string; name: string } | null }) => {
      if (itemId) {
        // Re-auth mode: no exchange needed, just refresh
        router.refresh();
        return;
      }

      // New connection: exchange public token
      try {
        const res = await fetch("/api/plaid/exchange", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            public_token: publicToken,
            institution: metadata.institution,
          }),
        });

        if (!res.ok) throw new Error("Failed to exchange token");
        router.refresh();
      } catch (err) {
        console.error("Failed to exchange token:", err);
      }
    },
    [itemId, router]
  );

  const { open, ready } = usePlaidLink({
    token: linkToken,
    onSuccess,
  });

  const isUpdateMode = !!itemId;
  const buttonLabel =
    label ?? (isUpdateMode ? "Re-authenticate" : "Connect Bank Account");
  const Icon = isUpdateMode ? RefreshCw : Landmark;

  return (
    <Button
      variant={variant}
      onClick={() => open()}
      disabled={!ready || loading}
      className="gap-2"
    >
      <Icon className="h-4 w-4" />
      {loading ? "Loading..." : buttonLabel}
    </Button>
  );
}
