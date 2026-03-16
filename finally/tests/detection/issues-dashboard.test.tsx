import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { IssuesDashboard } from "@/features/detection/components/IssuesDashboard";

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

const MOCK_ISSUES = [
  {
    id: "1",
    type: "excessive_fee",
    severity: "high",
    status: "new",
    title: "Excessive overdraft fee detected",
    description: "Your bank charged $35 for an overdraft.",
    evidence: [
      { transactionId: "t1", amount: 35, date: "2024-01-15", name: "Overdraft Fee" },
    ],
    estimatedImpact: 35,
    regulation: "EFTA",
    institutionName: "Chase",
    detectedAt: "2024-01-16T00:00:00Z",
  },
  {
    id: "2",
    type: "unfavorable_rate",
    severity: "low",
    status: "new",
    title: "Above-average APR",
    description: "Your credit card APR is above the national average.",
    evidence: [],
    estimatedImpact: null,
    regulation: null,
    institutionName: "Capital One",
    detectedAt: "2024-01-17T00:00:00Z",
  },
  {
    id: "3",
    type: "suspicious_pattern",
    severity: "medium",
    status: "viewed",
    title: "Recurring fee pattern",
    description: "Monthly maintenance fees totaling $60 over 6 months.",
    evidence: [
      { transactionId: "t2", amount: 10, date: "2024-01-01", name: "Monthly Fee" },
      { transactionId: "t3", amount: 10, date: "2024-02-01", name: "Monthly Fee" },
    ],
    estimatedImpact: 60,
    regulation: null,
    institutionName: "Chase",
    detectedAt: "2024-01-15T00:00:00Z",
  },
];

const MOCK_COUNTS = {
  total: 3,
  new: 2,
  high: 1,
  medium: 1,
  low: 1,
};

function setupFetchMock(issues = MOCK_ISSUES, counts = MOCK_COUNTS) {
  mockFetch.mockImplementation(async (url: string) => {
    if (typeof url === "string" && url.includes("/api/detection")) {
      return {
        ok: true,
        json: async () => ({ issues, counts }),
      };
    }
    return { ok: false, json: async () => ({}) };
  });
}

describe("IssuesDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders issues sorted by severity (high > medium > low)", async () => {
    setupFetchMock();
    render(<IssuesDashboard />);

    await waitFor(() => {
      expect(screen.getByText("Excessive overdraft fee detected")).toBeInTheDocument();
    });

    // All issues should be present
    expect(screen.getByText("Recurring fee pattern")).toBeInTheDocument();
    expect(screen.getByText("Above-average APR")).toBeInTheDocument();

    // Check ordering: high first, then medium, then low
    const titles = screen
      .getAllByRole("heading", { level: 3 })
      .map((el) => el.textContent);
    expect(titles[0]).toBe("Excessive overdraft fee detected"); // high
    expect(titles[1]).toBe("Recurring fee pattern"); // medium
    expect(titles[2]).toBe("Above-average APR"); // low
  });

  it("shows empty state when no issues", async () => {
    setupFetchMock([], { total: 0, new: 0, high: 0, medium: 0, low: 0 });
    render(<IssuesDashboard />);

    await waitFor(() => {
      expect(screen.getByText("No issues detected")).toBeInTheDocument();
    });

    expect(
      screen.getByText("Your accounts look good! We will keep monitoring for you.")
    ).toBeInTheDocument();
  });

  it("renders summary stat cards with counts", async () => {
    setupFetchMock();
    render(<IssuesDashboard />);

    await waitFor(() => {
      expect(screen.getByText("Total Issues")).toBeInTheDocument();
    });

    expect(screen.getByText("3")).toBeInTheDocument(); // total
    expect(screen.getByText("Potential Savings")).toBeInTheDocument();
    expect(screen.getByText("High Severity")).toBeInTheDocument();
    expect(screen.getByText("New Issues")).toBeInTheDocument();
  });

  it("renders filter controls", async () => {
    setupFetchMock();
    render(<IssuesDashboard />);

    await waitFor(() => {
      expect(screen.getByText("Run Detection")).toBeInTheDocument();
    });

    // Filter selects should exist
    expect(screen.getByText("All severity")).toBeInTheDocument();
    expect(screen.getByText("All types")).toBeInTheDocument();
    expect(screen.getByText("All status")).toBeInTheDocument();
  });

  it("displays estimated impact as potential savings", async () => {
    setupFetchMock();
    render(<IssuesDashboard />);

    await waitFor(() => {
      expect(screen.getByText(/Potential savings: \$35\.00/)).toBeInTheDocument();
    });
  });
});
