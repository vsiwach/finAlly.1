/**
 * CFPB Nonbank Registry / Enforcement Actions ingestion module.
 *
 * Scrapes enforcement actions from the CFPB enforcement actions page.
 * Since no structured API is available, this parses the HTML listing.
 */

import { db } from "@/shared/db";
import { nonbankRegistry } from "@/shared/db/schema/cfpb";
import { withRetry, logProgress } from "../lib/ingest";

const ENFORCEMENT_URL =
  "https://www.consumerfinance.gov/enforcement/actions/";

interface EnforcementAction {
  entityName: string;
  orderType: string | null;
  actionDate: Date | null;
  description: string | null;
  documentUrl: string | null;
}

/**
 * Parse a date string in various formats from the CFPB enforcement page.
 */
function parseDate(dateStr: string): Date | null {
  try {
    const cleaned = dateStr.trim();
    if (!cleaned) return null;

    const date = new Date(cleaned);
    return isNaN(date.getTime()) ? null : date;
  } catch {
    return null;
  }
}

/**
 * Ingest enforcement actions from the CFPB enforcement actions page.
 * Parses HTML to extract entity names, action types, dates, and document links.
 */
export async function ingestNonbankRegistry(): Promise<number> {
  logProgress("nonbank", "Starting nonbank registry ingestion...");

  let ingested = 0;

  try {
    const res = await withRetry(() => fetch(ENFORCEMENT_URL));

    if (!res.ok) {
      throw new Error(`Enforcement actions page error: ${res.status}`);
    }

    const html = await res.text();
    const actions: EnforcementAction[] = [];

    // Extract enforcement action entries from HTML
    // The page typically lists actions with entity names as links
    const entryPattern =
      /<li[^>]*class="[^"]*o-post-preview[^"]*"[^>]*>[\s\S]*?<\/li>/gi;
    let match;

    while ((match = entryPattern.exec(html)) !== null) {
      try {
        const entry = match[0];

        // Extract entity name from heading link
        const nameMatch = entry.match(
          /<a[^>]+class="[^"]*post-preview__link[^"]*"[^>]*>([^<]+)<\/a>/i
        ) || entry.match(/<h[1-6][^>]*>.*?<a[^>]*>([^<]+)<\/a>/i);

        // Extract date
        const dateMatch = entry.match(
          /<time[^>]*datetime="([^"]*)"[^>]*>/i
        ) || entry.match(/<span[^>]*class="[^"]*date[^"]*"[^>]*>([^<]+)<\/span>/i);

        // Extract document URL
        const urlMatch = entry.match(
          /<a[^>]+href="([^"]*)"[^>]*class="[^"]*post-preview__link[^"]*"/i
        ) || entry.match(/<a[^>]+class="[^"]*post-preview__link[^"]*"[^>]*href="([^"]*)"/i);

        // Extract description/summary
        const descMatch = entry.match(
          /<div[^>]*class="[^"]*post-preview__description[^"]*"[^>]*>([\s\S]*?)<\/div>/i
        );

        if (nameMatch) {
          actions.push({
            entityName: nameMatch[1].trim(),
            orderType: null, // Determined from page context if available
            actionDate: dateMatch ? parseDate(dateMatch[1]) : null,
            description: descMatch
              ? descMatch[1].replace(/<[^>]*>/g, "").trim()
              : null,
            documentUrl: urlMatch
              ? urlMatch[1].startsWith("http")
                ? urlMatch[1]
                : `https://www.consumerfinance.gov${urlMatch[1]}`
              : null,
          });
        }
      } catch (parseError) {
        console.warn(
          "[ingest:nonbank] Failed to parse enforcement entry:",
          parseError
        );
      }
    }

    // If structured parsing failed, try a simpler link-based approach
    if (actions.length === 0) {
      const simpleLinkPattern =
        /<a[^>]+href="(\/enforcement\/actions\/[^"]+)"[^>]*>([^<]+)<\/a>/gi;
      let simpleMatch;

      while ((simpleMatch = simpleLinkPattern.exec(html)) !== null) {
        const [, url, name] = simpleMatch;
        actions.push({
          entityName: name.trim(),
          orderType: null,
          actionDate: null,
          description: null,
          documentUrl: `https://www.consumerfinance.gov${url}`,
        });
      }
    }

    logProgress(
      "nonbank",
      `Parsed ${actions.length} enforcement actions from page`
    );

    for (const action of actions) {
      try {
        await db
          .insert(nonbankRegistry)
          .values({
            entityName: action.entityName,
            orderType: action.orderType,
            actionDate: action.actionDate,
            description: action.description,
            documentUrl: action.documentUrl,
          })
          .onConflictDoNothing();

        ingested++;
      } catch (error) {
        console.error(
          `[ingest:nonbank] Failed to store ${action.entityName}:`,
          error
        );
      }
    }
  } catch (error) {
    console.error("[ingest:nonbank] Ingestion failed:", error);
  }

  logProgress("nonbank", `Ingested ${ingested} enforcement actions`);
  return ingested;
}
