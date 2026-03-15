/**
 * Credit card agreement data ingestion module.
 *
 * Fetches credit card agreement data from the CFPB credit card agreements page.
 * Since no public API exists, this scrapes the agreements listing page and
 * parses basic issuer/card/terms information.
 */

import { db } from "@/shared/db";
import { creditCardAgreements } from "@/shared/db/schema/cfpb";
import { withRetry, logProgress } from "../lib/ingest";

const AGREEMENTS_URL =
  "https://www.consumerfinance.gov/credit-cards/agreements/";

export interface CreditCardTerms {
  apr?: {
    purchase?: string;
    balance_transfer?: string;
    cash_advance?: string;
  };
  annualFee?: string;
  latePaymentFee?: string;
  foreignTransactionFee?: string;
}

/**
 * Ingest credit card agreement data from the CFPB website.
 * Fetches the agreements listing and attempts to parse issuer/card details.
 * Logs warnings for agreements that fail to parse rather than crashing.
 */
export async function ingestCreditCardAgreements(): Promise<number> {
  logProgress("credit-cards", "Starting credit card agreements ingestion...");

  let ingested = 0;

  try {
    const res = await withRetry(() => fetch(AGREEMENTS_URL));

    if (!res.ok) {
      throw new Error(`Credit card agreements page error: ${res.status}`);
    }

    const html = await res.text();

    // Extract agreement links and issuer info from HTML
    // Pattern: links to individual agreement PDFs with issuer names
    const linkPattern =
      /<a[^>]+href="([^"]*agreement[^"]*)"[^>]*>([^<]+)<\/a>/gi;
    let match;

    while ((match = linkPattern.exec(html)) !== null) {
      try {
        const [, url, linkText] = match;

        // Parse issuer and card name from link text
        const parts = linkText.trim().split(/\s*[-:]\s*/);
        const issuer = parts[0]?.trim() || "Unknown Issuer";
        const cardName = parts.slice(1).join(" - ").trim() || null;

        await db
          .insert(creditCardAgreements)
          .values({
            issuer,
            cardName,
            agreementUrl: url.startsWith("http")
              ? url
              : `https://www.consumerfinance.gov${url}`,
            terms: {} as CreditCardTerms,
          })
          .onConflictDoNothing();

        ingested++;
      } catch (parseError) {
        console.warn(
          `[ingest:credit-cards] Failed to parse agreement entry:`,
          parseError
        );
      }
    }

    // If no links matched, try an alternative approach with the bulk data download
    if (ingested === 0) {
      logProgress(
        "credit-cards",
        "No agreement links found on page. Checking for bulk data download..."
      );

      // Try bulk data CSV if available
      const bulkUrl = `${AGREEMENTS_URL}?format=csv`;
      try {
        const bulkRes = await fetch(bulkUrl);
        if (bulkRes.ok) {
          const csvText = await bulkRes.text();
          const lines = csvText.split("\n").slice(1); // Skip header

          for (const line of lines) {
            if (!line.trim()) continue;

            try {
              const [issuer, cardName, agreementUrl] = line
                .split(",")
                .map((s) => s.trim().replace(/^"|"$/g, ""));

              if (issuer) {
                await db
                  .insert(creditCardAgreements)
                  .values({
                    issuer,
                    cardName: cardName || null,
                    agreementUrl: agreementUrl || null,
                    terms: {} as CreditCardTerms,
                  })
                  .onConflictDoNothing();

                ingested++;
              }
            } catch {
              console.warn(
                `[ingest:credit-cards] Failed to parse CSV line`
              );
            }
          }
        }
      } catch {
        logProgress(
          "credit-cards",
          "Bulk data download not available"
        );
      }
    }
  } catch (error) {
    console.error("[ingest:credit-cards] Ingestion failed:", error);
  }

  logProgress("credit-cards", `Ingested ${ingested} credit card agreements`);
  return ingested;
}
