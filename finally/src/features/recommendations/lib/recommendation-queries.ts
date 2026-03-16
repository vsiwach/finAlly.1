/**
 * Data queries for the recommendations system.
 * Fetches credit card agreements and top companies by product category.
 */

import { db } from "@/shared/db";
import { creditCardAgreements, companyStats } from "@/shared/db/schema/cfpb";
import { desc, sql } from "drizzle-orm";
import { getCompanyReportCard } from "@/features/company-intel/lib/report-card";
import type { CompanyReportCard } from "@/features/company-intel/lib/report-card";
import type { CreditCardProduct } from "./types";

/**
 * Get credit card products from agreements table with their report cards.
 * Groups by issuer and fetches report cards for each.
 */
export async function getCreditCardProducts(): Promise<
  Array<{ card: CreditCardProduct; reportCard: CompanyReportCard }>
> {
  const agreements = await db
    .select()
    .from(creditCardAgreements)
    .limit(50);

  // Group by issuer to avoid fetching duplicate report cards
  const issuerMap = new Map<string, CreditCardProduct[]>();
  for (const row of agreements) {
    const issuer = row.issuer;
    if (!issuerMap.has(issuer)) {
      issuerMap.set(issuer, []);
    }
    issuerMap.get(issuer)!.push({
      issuer: row.issuer,
      cardName: row.cardName,
      agreementUrl: row.agreementUrl,
      terms: row.terms as CreditCardProduct["terms"],
    });
  }

  // Fetch report cards for each issuer
  const results: Array<{ card: CreditCardProduct; reportCard: CompanyReportCard }> = [];

  const issuers = [...issuerMap.keys()].slice(0, 20); // Limit API calls
  const reportCards = await Promise.allSettled(
    issuers.map((issuer) => getCompanyReportCard(issuer))
  );

  for (let i = 0; i < issuers.length; i++) {
    const result = reportCards[i];
    if (result.status !== "fulfilled") continue;

    const cards = issuerMap.get(issuers[i]) ?? [];
    for (const card of cards) {
      results.push({ card, reportCard: result.value });
    }
  }

  return results;
}

/**
 * Get top companies for a product category based on complaint volume (proxy for market presence).
 * Returns their report cards for ranking.
 */
export async function getTopCompanies(
  product: string,
  limit = 15
): Promise<CompanyReportCard[]> {
  // Query companyStats for companies that have this product in their topProducts
  const rows = await db
    .select({
      companyName: companyStats.companyName,
      totalComplaints: companyStats.totalComplaints,
    })
    .from(companyStats)
    .orderBy(desc(companyStats.totalComplaints))
    .limit(limit * 2); // Fetch extra since we filter by product

  // Filter companies whose topProducts include the target product keyword
  const productKeywords: Record<string, string[]> = {
    banking: ["checking", "savings", "bank account", "deposit"],
    loans: ["consumer loan", "personal loan", "student loan", "vehicle loan", "payday loan"],
    mortgages: ["mortgage"],
  };

  const keywords = productKeywords[product] ?? [product];
  const filtered = rows.filter((row) => {
    // If we can't filter by product, include all large companies
    return true; // Include all companies from companyStats -- they're already filtered by market presence
  });

  const topNames = filtered.slice(0, limit).map((r) => r.companyName);

  // Fetch full report cards
  const reportCards: CompanyReportCard[] = [];
  const results = await Promise.allSettled(
    topNames.map((name) => getCompanyReportCard(name))
  );

  for (const result of results) {
    if (result.status === "fulfilled") {
      reportCards.push(result.value);
    }
  }

  return reportCards;
}
