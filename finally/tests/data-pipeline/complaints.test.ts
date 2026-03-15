import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock global fetch
const mockFetch = vi.fn();
vi.stubGlobal("fetch", mockFetch);

import {
  searchComplaints,
  getCompanyAggregations,
  suggestCompany,
} from "@/shared/lib/cfpb-client";

import type {
  ComplaintSearchParams,
  ComplaintResponse,
  ComplaintHit,
  CompanyAggregation,
} from "@/shared/lib/cfpb-client";

describe("CFPB Complaint API Client", () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  describe("searchComplaints", () => {
    it("returns typed response with hits array and total count for search_term", async () => {
      const mockResponse: ComplaintResponse = {
        hits: {
          hits: [
            {
              _source: {
                complaint_id: "12345",
                company: "TEST BANK",
                product: "Checking or savings account",
                issue: "Managing an account",
                complaint_what_happened: "Had an issue with my bank account",
                date_received: "2024-01-15",
                state: "CA",
                timely: "Yes",
                consumer_disputed: "No",
                company_response: "Closed with explanation",
              },
            },
          ],
          total: 1,
        },
        aggregations: {},
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await searchComplaints({ search_term: "bank" });
      expect(result.hits.hits).toHaveLength(1);
      expect(result.hits.total).toBe(1);
      expect(result.hits.hits[0]._source.complaint_id).toBe("12345");

      const calledUrl = mockFetch.mock.calls[0][0] as string;
      expect(calledUrl).toContain("search_term=bank");
    });

    it("returns results with complaint_what_happened field for company search", async () => {
      const mockResponse: ComplaintResponse = {
        hits: {
          hits: [
            {
              _source: {
                complaint_id: "67890",
                company: "BANK OF AMERICA, NATIONAL ASSOCIATION",
                product: "Credit card",
                issue: "Billing disputes",
                complaint_what_happened: "Unauthorized charges on my credit card",
                date_received: "2024-02-20",
                state: "NY",
                timely: "Yes",
                consumer_disputed: "Yes",
                company_response: "Closed with monetary relief",
              },
            },
          ],
          total: 1,
        },
        aggregations: {},
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await searchComplaints({
        company: "BANK OF AMERICA, NATIONAL ASSOCIATION",
      });

      expect(result.hits.hits[0]._source.complaint_what_happened).toBe(
        "Unauthorized charges on my credit card"
      );
    });

    it("constructs URL with all provided params", async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ hits: { hits: [], total: 0 }, aggregations: {} }),
      });

      await searchComplaints({
        search_term: "mortgage",
        state: "CA",
        size: 10,
        frm: 20,
      });

      const calledUrl = mockFetch.mock.calls[0][0] as string;
      expect(calledUrl).toContain("search_term=mortgage");
      expect(calledUrl).toContain("state=CA");
      expect(calledUrl).toContain("size=10");
      expect(calledUrl).toContain("frm=20");
    });

    it("throws on non-OK response", async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 500 });

      await expect(searchComplaints({ search_term: "test" })).rejects.toThrow(
        "CFPB API error: 500"
      );
    });
  });

  describe("suggestCompany", () => {
    it("returns company name suggestions array", async () => {
      const mockSuggestions = ["CHASE BANK USA", "JPMORGAN CHASE & CO."];

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockSuggestions),
      });

      const result = await suggestCompany("chase");
      expect(result).toEqual(mockSuggestions);
      expect(Array.isArray(result)).toBe(true);

      const calledUrl = mockFetch.mock.calls[0][0] as string;
      expect(calledUrl).toContain("_suggest_company");
      expect(calledUrl).toContain("text=chase");
    });
  });

  describe("getCompanyAggregations", () => {
    it("returns aggregation buckets for products, issues, response types", async () => {
      const mockResponse: ComplaintResponse = {
        hits: { hits: [], total: 5000 },
        aggregations: {
          product: {
            buckets: [
              { key: "Credit card", doc_count: 2000 },
              { key: "Checking or savings account", doc_count: 1500 },
            ],
          },
          issue: {
            buckets: [
              { key: "Billing disputes", doc_count: 1000 },
              { key: "Managing an account", doc_count: 800 },
            ],
          },
          company_response: {
            buckets: [
              { key: "Closed with explanation", doc_count: 3000 },
              { key: "Closed with monetary relief", doc_count: 500 },
            ],
          },
          timely: {
            buckets: [
              { key: "Yes", doc_count: 4500 },
              { key: "No", doc_count: 500 },
            ],
          },
        },
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve(mockResponse),
      });

      const result = await getCompanyAggregations("WELLS FARGO");
      expect(result.aggregations.product.buckets).toHaveLength(2);
      expect(result.aggregations.issue.buckets).toHaveLength(2);
      expect(result.aggregations.company_response.buckets).toHaveLength(2);
    });
  });
});

// Type-level tests: ensure interfaces export correctly
describe("Type exports", () => {
  it("ComplaintSearchParams type exists", () => {
    const params: ComplaintSearchParams = { search_term: "test" };
    expect(params.search_term).toBe("test");
  });

  it("ComplaintHit type has expected fields", () => {
    const hit: ComplaintHit = {
      _source: {
        complaint_id: "1",
        company: "Test",
        product: "Test",
        issue: "Test",
        complaint_what_happened: "Test",
        date_received: "2024-01-01",
        state: "CA",
        timely: "Yes",
        consumer_disputed: "No",
        company_response: "Closed",
      },
    };
    expect(hit._source.complaint_id).toBe("1");
  });
});
