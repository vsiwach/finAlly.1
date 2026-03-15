/**
 * Typed CFPB Consumer Complaint Database API client.
 *
 * Base URL: https://www.consumerfinance.gov/data-research/consumer-complaints/search/api/v1/
 *
 * IMPORTANT: Use `search_term` for user-facing searches, not the `company` filter
 * which requires exact legal entity names (e.g., "BANK OF AMERICA, NATIONAL ASSOCIATION").
 * Use `suggestCompany()` for company name autocomplete.
 */

const COMPLAINTS_BASE =
  "https://www.consumerfinance.gov/data-research/consumer-complaints/search/api/v1/";

// ---- Types ----

export interface ComplaintSearchParams {
  search_term?: string;
  company?: string;
  product?: string;
  issue?: string;
  state?: string;
  date_received_min?: string;
  date_received_max?: string;
  size?: number;
  frm?: number;
  sort?: string;
  no_aggs?: boolean;
}

export interface ComplaintHit {
  _source: {
    complaint_id: string;
    company: string;
    product: string;
    issue: string;
    complaint_what_happened: string;
    date_received: string;
    state: string;
    timely: string;
    consumer_disputed: string;
    company_response: string;
  };
}

export interface AggregationBucket {
  key: string;
  doc_count: number;
}

export interface Aggregation {
  buckets: AggregationBucket[];
}

export interface CompanyAggregation {
  product: Aggregation;
  issue: Aggregation;
  company_response: Aggregation;
  timely: Aggregation;
  [key: string]: Aggregation;
}

export interface ComplaintResponse {
  hits: {
    hits: ComplaintHit[];
    total: number;
  };
  aggregations: Partial<CompanyAggregation> | Record<string, Aggregation>;
}

// ---- API Functions ----

/**
 * Search the CFPB Consumer Complaint Database.
 * Uses Next.js fetch caching with 5-minute revalidation.
 */
export async function searchComplaints(
  params: ComplaintSearchParams
): Promise<ComplaintResponse> {
  const url = new URL(COMPLAINTS_BASE);

  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined) {
      url.searchParams.set(key, String(val));
    }
  });

  const res = await fetch(url.toString(), {
    next: { revalidate: 300 },
  } as RequestInit);

  if (!res.ok) {
    throw new Error(`CFPB API error: ${res.status}`);
  }

  return res.json();
}

/**
 * Get aggregation data for a specific company.
 * Returns product, issue, response type, and timeliness breakdowns.
 */
export async function getCompanyAggregations(
  company: string
): Promise<ComplaintResponse> {
  return searchComplaints({
    company,
    size: 0,
    no_aggs: false,
  });
}

/**
 * Autocomplete company names using the CFPB suggest endpoint.
 * Returns an array of company name strings.
 */
export async function suggestCompany(text: string): Promise<string[]> {
  const url = new URL(`${COMPLAINTS_BASE}_suggest_company`);
  url.searchParams.set("text", text);

  const res = await fetch(url.toString(), {
    next: { revalidate: 300 },
  } as RequestInit);

  if (!res.ok) {
    throw new Error(`CFPB suggest API error: ${res.status}`);
  }

  return res.json();
}
