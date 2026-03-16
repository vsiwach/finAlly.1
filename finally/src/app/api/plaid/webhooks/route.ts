import { verifyPlaidWebhook, dispatchWebhook } from "@/features/accounts/lib/plaid-webhooks";

/**
 * POST /api/plaid/webhooks
 *
 * Receives Plaid webhook events. NO auth -- Plaid calls this directly.
 * Verifies JWT signature before processing.
 * Returns 200 even on dispatch errors to prevent Plaid retries for app-level issues.
 */
export async function POST(req: Request) {
  const body = await req.text();
  const plaidVerification = req.headers.get("plaid-verification");

  if (!plaidVerification) {
    return Response.json(
      { error: "Missing plaid-verification header" },
      { status: 400 }
    );
  }

  // Verify webhook JWT signature + body hash
  try {
    await verifyPlaidWebhook(body, plaidVerification);
  } catch (error) {
    console.error("Webhook verification failed:", error);
    return Response.json(
      { error: "Webhook verification failed" },
      { status: 401 }
    );
  }

  // Dispatch webhook -- wrap in try/catch to return 200 even on app errors
  // (Plaid retries on non-2xx, and we don't want retries for app-level errors)
  try {
    const webhook = JSON.parse(body);
    await dispatchWebhook(webhook);
  } catch (error) {
    console.error("Webhook dispatch error:", error);
  }

  return Response.json({ received: true });
}
