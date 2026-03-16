import type { CompanyReportCard } from "@/features/company-intel/lib/report-card";

export type ProductCategory = "credit_cards" | "banking" | "loans" | "mortgages";

export interface ProductScore {
  companyName: string;
  productName: string;
  overallScore: number; // 0-100
  complaintScore: number; // 0-100
  featureScore: number | null; // 0-100, null if no feature data
  reportCard: CompanyReportCard;
  features: Record<string, string | number | null>;
}

export interface UserFinancialProfile {
  hasCheckingAccount: boolean;
  hasCreditCard: boolean;
  hasMortgage: boolean;
  hasStudentLoan: boolean;
  totalBalance: number;
  avgMonthlySpend: number;
  detectedIssueTypes: string[];
  connectedInstitutions: string[];
}

export interface CreditCardProduct {
  issuer: string;
  cardName: string | null;
  agreementUrl: string | null;
  terms: {
    purchaseApr?: number;
    introApr?: number;
    annualFee?: number;
    lateFee?: number;
    balanceTransferFee?: number;
    [key: string]: unknown;
  } | null;
}

export interface RankedRecommendation {
  category: ProductCategory;
  products: ProductScore[];
  hasFeatureData: boolean;
  disclaimer: string | null;
}
