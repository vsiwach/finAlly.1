import { db } from "@/shared/db";
import { plaidItems } from "@/shared/db/schema/plaid";
import { plaidClient } from "@/features/accounts/lib/plaid-client";
import { syncTransactions } from "@/features/accounts/lib/plaid-sync";
import { runDetection } from "@/features/detection/lib/detection-engine";
import { importJWK, jwtVerify } from "jose";
import { eq } from "drizzle-orm";
import crypto from "crypto";

/**
 * Verify a Plaid webhook JWT signature and body hash.
 *
 * Steps:
 * 1. Decode JWT header, verify alg=ES256
 * 2. Fetch verification key from Plaid by kid
 * 3. Verify JWT with jose (maxTokenAge 5min)
 * 4. SHA-256 hash body, constant-time compare with payload claim
 */
export async function verifyPlaidWebhook(
  body: string,
  plaidVerification: string
): Promise<void> {
  // Decode JWT header
  const [headerB64] = plaidVerification.split(".");
  const headerJson = Buffer.from(headerB64, "base64url").toString("utf-8");
  const header = JSON.parse(headerJson);

  // Verify algorithm
  if (header.alg !== "ES256") {
    throw new Error(
      `Invalid webhook JWT algorithm: ${header.alg}, expected ES256`
    );
  }

  // Fetch verification key from Plaid
  const keyResponse = await plaidClient.webhookVerificationKeyGet({
    key_id: header.kid,
  });
  const jwk = keyResponse.data.key;

  // Import JWK and verify JWT
  const key = await importJWK(jwk);
  const { payload } = await jwtVerify(plaidVerification, key, {
    maxTokenAge: "5 min",
  });

  // Compute SHA-256 of body
  const bodyHash = crypto.createHash("sha256").update(body).digest("hex");

  // Constant-time compare using Node.js crypto
  const expectedHash = payload.request_body_sha256 as string;
  const hashesMatch =
    bodyHash.length === expectedHash.length &&
    crypto.timingSafeEqual(Buffer.from(bodyHash), Buffer.from(expectedHash));

  if (!hashesMatch) {
    throw new Error("Webhook body hash mismatch");
  }
}

interface WebhookPayload {
  webhook_type: string;
  webhook_code: string;
  item_id: string;
}

/**
 * Dispatch a verified webhook to the appropriate handler.
 */
export async function dispatchWebhook(webhook: WebhookPayload): Promise<void> {
  const { webhook_type, webhook_code, item_id } = webhook;

  // Look up item
  const [item] = await db
    .select()
    .from(plaidItems)
    .where(eq(plaidItems.plaidItemId, item_id));

  if (!item) {
    console.warn(`Webhook for unknown item: ${item_id}`);
    return;
  }

  if (webhook_type === "TRANSACTIONS") {
    if (
      webhook_code === "SYNC_UPDATES_AVAILABLE" ||
      webhook_code === "INITIAL_UPDATE"
    ) {
      await syncTransactions(item.accessToken, item.plaidItemId);
      // Fire-and-forget: run detection asynchronously after successful sync
      runDetection(item.userId).catch((err) =>
        console.error("Detection run failed after webhook sync:", err)
      );
    }
  } else if (webhook_type === "ITEM") {
    if (webhook_code === "ERROR" || webhook_code === "PENDING_EXPIRATION") {
      await db
        .update(plaidItems)
        .set({ status: "login_required" })
        .where(eq(plaidItems.id, item.id));
    } else if (webhook_code === "LOGIN_REPAIRED") {
      await db
        .update(plaidItems)
        .set({ status: "active" })
        .where(eq(plaidItems.id, item.id));
    }
  }
}
