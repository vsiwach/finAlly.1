/**
 * Maps Plaid institution display names to their CFPB legal entity names.
 * The CFPB complaint database uses exact legal names for company filtering.
 */

import { suggestCompany } from "@/shared/lib/cfpb-client";

/**
 * Top-20 institution name mappings: Plaid display name -> CFPB legal entity name.
 * Case-insensitive lookup is performed via resolveCfpbName.
 */
export const INSTITUTION_NAME_MAP: Record<string, string> = {
  Chase: "JPMORGAN CHASE & CO.",
  "Bank of America": "BANK OF AMERICA, NATIONAL ASSOCIATION",
  "Wells Fargo": "WELLS FARGO & COMPANY",
  Citi: "CITIBANK, N.A.",
  Citibank: "CITIBANK, N.A.",
  "Capital One": "CAPITAL ONE FINANCIAL CORPORATION",
  "US Bank": "U.S. BANCORP",
  "U.S. Bank": "U.S. BANCORP",
  PNC: "PNC BANK N.A.",
  "PNC Bank": "PNC BANK N.A.",
  "TD Bank": "TD BANK US HOLDING COMPANY",
  Truist: "TRUIST FINANCIAL CORPORATION",
  Ally: "ALLY FINANCIAL INC.",
  "Ally Bank": "ALLY FINANCIAL INC.",
  Discover: "DISCOVER BANK",
  "American Express": "AMERICAN EXPRESS COMPANY",
  "Navy Federal": "NAVY FEDERAL CREDIT UNION",
  "Navy Federal Credit Union": "NAVY FEDERAL CREDIT UNION",
  USAA: "UNITED SERVICES AUTOMOBILE ASSOCIATION",
  "Charles Schwab": "CHARLES SCHWAB & CO., INC.",
  "Goldman Sachs": "GOLDMAN SACHS BANK USA",
  "Morgan Stanley": "MORGAN STANLEY",
  SoFi: "SOCIAL FINANCE, INC.",
  Chime: "CHIME FINANCIAL, INC.",
  "Fifth Third": "FIFTH THIRD BANK, NATIONAL ASSOCIATION",
  "Fifth Third Bank": "FIFTH THIRD BANK, NATIONAL ASSOCIATION",
};

/** Lowercase map for case-insensitive lookup */
const LOWER_MAP = new Map(
  Object.entries(INSTITUTION_NAME_MAP).map(([k, v]) => [k.toLowerCase(), v])
);

/**
 * Resolve a Plaid institution name to a CFPB legal entity name.
 * 1. Check hardcoded map (case-insensitive)
 * 2. Fall back to CFPB suggest API
 * 3. Return null if unresolved
 */
export async function resolveCfpbName(
  plaidInstitutionName: string
): Promise<string | null> {
  // Check hardcoded map first (case-insensitive)
  const mapped = LOWER_MAP.get(plaidInstitutionName.toLowerCase());
  if (mapped) return mapped;

  // Fall back to CFPB suggest API
  try {
    const suggestions = await suggestCompany(plaidInstitutionName);
    return suggestions.length > 0 ? suggestions[0] : null;
  } catch {
    return null;
  }
}
