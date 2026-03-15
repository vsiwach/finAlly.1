/**
 * Weekly data refresh cron endpoint.
 *
 * Authenticated via Bearer token matching CRON_SECRET env var.
 * Designed for Vercel Hobby plan: daily cron with Sunday check for weekly execution.
 * Each data source is wrapped in try/catch so one failure doesn't block others.
 */

import { ingestCompanyStats } from "@/features/data-pipeline/sources/complaints";
import { ingestAskCfpbArticles } from "@/features/data-pipeline/sources/ask-cfpb";
import { ingestHmdaData } from "@/features/data-pipeline/sources/hmda";
import { ingestCreditCardAgreements } from "@/features/data-pipeline/sources/credit-cards";
import { ingestWellBeingSurvey } from "@/features/data-pipeline/sources/well-being";
import { ingestNonbankRegistry } from "@/features/data-pipeline/sources/nonbank";

export async function GET(request: Request): Promise<Response> {
  // Authenticate via Bearer token
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  // Hobby plan: daily cron with Sunday check for weekly execution
  const today = new Date();
  if (today.getDay() !== 0) {
    return Response.json({
      skipped: true,
      reason: "not refresh day",
      day: today.toISOString(),
    });
  }

  const results: Record<string, { success: boolean; count?: number; error?: string }> = {};

  // Run each source independently -- one failure doesn't block others
  const sources = [
    { name: "companyStats", fn: ingestCompanyStats },
    { name: "askCfpbArticles", fn: ingestAskCfpbArticles },
    { name: "hmdaData", fn: ingestHmdaData },
    { name: "creditCardAgreements", fn: ingestCreditCardAgreements },
    { name: "wellBeingSurvey", fn: ingestWellBeingSurvey },
    { name: "nonbankRegistry", fn: ingestNonbankRegistry },
  ];

  for (const source of sources) {
    try {
      const count = await source.fn();
      results[source.name] = { success: true, count };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[cron] ${source.name} failed:`, message);
      results[source.name] = { success: false, error: message };
    }
  }

  return Response.json({
    success: true,
    timestamp: today.toISOString(),
    results,
  });
}
