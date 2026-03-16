/**
 * Category-specific ranking formulas for product recommendations.
 * Rankings based on consumer outcomes (complaint metrics + product features),
 * not affiliate commissions.
 */

import type { CompanyReportCard } from "@/features/company-intel/lib/report-card";
import type {
  ProductScore,
  CreditCardProduct,
  UserFinancialProfile,
} from "./types";

/**
 * Compute a complaint score (0-100) from a company report card.
 * - Timely response rate: 40% weight
 * - Inverse dispute rate: 30% weight
 * - Inverse complaint volume percentile: 30% weight
 *
 * Uses rates (not raw counts) to avoid penalizing large banks.
 */
export function computeComplaintScore(reportCard: CompanyReportCard): number {
  // Timely response rate is already 0-1, scale to 0-100
  const timelyScore = (reportCard.timelyResponseRate ?? 0) * 100;

  // Inverse dispute rate: lower dispute rate = better score
  const inverseDisputeScore = (1 - (reportCard.disputeRate ?? 0)) * 100;

  // For complaint volume, use a logarithmic normalization.
  // We use rate-based metrics primarily, so volume has reduced impact.
  // Normalize: score = 100 - min(100, log10(complaints) * 15)
  // This means: 1 complaint = 100, 100 complaints = 70, 10000 = 40, 100000 = 25
  // But since we weight this at only 30%, large banks aren't unfairly penalized.
  const volumeScore = Math.max(
    0,
    100 - Math.min(100, Math.log10(Math.max(1, reportCard.totalComplaints)) * 15)
  );

  const score =
    timelyScore * 0.4 + inverseDisputeScore * 0.3 + volumeScore * 0.3;

  return Math.round(Math.max(0, Math.min(100, score)));
}

/**
 * Compute a feature score (0-100) for a credit card based on its terms.
 * Lower APR, lower fees = higher score.
 */
function computeCreditCardFeatureScore(terms: {
  purchaseApr?: number;
  annualFee?: number;
  lateFee?: number;
}): number {
  // Normalize APR: 0% = 100, 30% = 0
  const aprScore = terms.purchaseApr != null
    ? Math.max(0, 100 - (terms.purchaseApr / 30) * 100)
    : 50; // neutral if unknown

  // Normalize annual fee: $0 = 100, $500+ = 0
  const feeScore = terms.annualFee != null
    ? Math.max(0, 100 - (terms.annualFee / 500) * 100)
    : 50;

  // Normalize late fee: $0 = 100, $50+ = 0
  const lateFeeScore = terms.lateFee != null
    ? Math.max(0, 100 - (terms.lateFee / 50) * 100)
    : 50;

  // Weight: APR 50%, annual fee 30%, late fee 20%
  return Math.round(aprScore * 0.5 + feeScore * 0.3 + lateFeeScore * 0.2);
}

/**
 * Rank credit cards by composite score: complaint score (40%) + feature score (60%).
 * Cards with agreement data get full scoring; others get complaint-only with disclosure.
 */
export function rankCreditCards(
  cards: Array<{ card: CreditCardProduct; reportCard: CompanyReportCard }>,
  _profile: UserFinancialProfile
): ProductScore[] {
  const scored = cards.map(({ card, reportCard }) => {
    const complaintScore = computeComplaintScore(reportCard);

    const hasTerms = card.terms != null;
    const featureScore = hasTerms
      ? computeCreditCardFeatureScore(card.terms!)
      : null;

    // Composite: if terms available, 40% complaint + 60% feature; otherwise complaint only
    const overallScore = featureScore != null
      ? Math.round(complaintScore * 0.4 + featureScore * 0.6)
      : complaintScore;

    const features: Record<string, string | number | null> = {};
    if (card.terms) {
      features.purchaseApr = card.terms.purchaseApr ?? null;
      features.annualFee = card.terms.annualFee ?? null;
      features.lateFee = card.terms.lateFee ?? null;
      features.introApr = card.terms.introApr ?? null;
    }

    return {
      companyName: reportCard.companyName,
      productName: card.cardName ?? `${card.issuer} Card`,
      overallScore,
      complaintScore,
      featureScore,
      reportCard,
      features,
    } satisfies ProductScore;
  });

  return scored.sort((a, b) => b.overallScore - a.overallScore);
}

/**
 * Rank banking companies by complaint score only.
 * No systematic feature data available for checking/savings accounts.
 */
export function rankBanking(
  companies: CompanyReportCard[],
  _profile: UserFinancialProfile
): ProductScore[] {
  return companies
    .map((reportCard) => ({
      companyName: reportCard.companyName,
      productName: `${reportCard.companyName} Banking`,
      overallScore: computeComplaintScore(reportCard),
      complaintScore: computeComplaintScore(reportCard),
      featureScore: null,
      reportCard,
      features: {},
    }))
    .sort((a, b) => b.overallScore - a.overallScore);
}

/**
 * Rank loan companies by complaint score only.
 * No systematic feature comparison data for consumer loans.
 */
export function rankLoans(
  companies: CompanyReportCard[],
  _profile: UserFinancialProfile
): ProductScore[] {
  return companies
    .map((reportCard) => ({
      companyName: reportCard.companyName,
      productName: `${reportCard.companyName} Loans`,
      overallScore: computeComplaintScore(reportCard),
      complaintScore: computeComplaintScore(reportCard),
      featureScore: null,
      reportCard,
      features: {},
    }))
    .sort((a, b) => b.overallScore - a.overallScore);
}

/**
 * Rank mortgage companies by complaint score (50%) + HMDA metrics (50%) if available.
 * Falls back to complaint-only if no HMDA data.
 */
export function rankMortgages(
  companies: CompanyReportCard[],
  _profile: UserFinancialProfile
): ProductScore[] {
  // HMDA integration deferred -- rank by complaint score only for now
  return companies
    .map((reportCard) => ({
      companyName: reportCard.companyName,
      productName: `${reportCard.companyName} Mortgage`,
      overallScore: computeComplaintScore(reportCard),
      complaintScore: computeComplaintScore(reportCard),
      featureScore: null,
      reportCard,
      features: {},
    }))
    .sort((a, b) => b.overallScore - a.overallScore);
}
