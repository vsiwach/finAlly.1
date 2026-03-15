import { describe, it, expect } from "vitest";
import {
  formatCurrency,
  formatPercent,
  formatCompactNumber,
  formatDate,
} from "@/features/design-system/lib/formatters";

describe("formatCurrency", () => {
  it("formats positive amounts with dollar sign and 2 decimals", () => {
    expect(formatCurrency(1234.56)).toBe("$1,234.56");
  });

  it("formats negative amounts", () => {
    expect(formatCurrency(-50)).toBe("-$50.00");
  });

  it("formats zero", () => {
    expect(formatCurrency(0)).toBe("$0.00");
  });

  it("formats large numbers with commas", () => {
    expect(formatCurrency(1000000)).toBe("$1,000,000.00");
  });

  it("rounds to 2 decimal places", () => {
    expect(formatCurrency(99.999)).toBe("$100.00");
  });
});

describe("formatPercent", () => {
  it("formats with 1 decimal place by default", () => {
    expect(formatPercent(12.34)).toBe("12.3%");
  });

  it("formats zero", () => {
    expect(formatPercent(0)).toBe("0.0%");
  });

  it("formats 100%", () => {
    expect(formatPercent(100)).toBe("100.0%");
  });

  it("formats negative percentages", () => {
    expect(formatPercent(-5.5)).toBe("-5.5%");
  });
});

describe("formatCompactNumber", () => {
  it("formats millions with M suffix", () => {
    expect(formatCompactNumber(1500000)).toBe("1.5M");
  });

  it("keeps small numbers as-is", () => {
    expect(formatCompactNumber(999)).toBe("999");
  });

  it("formats thousands with K suffix", () => {
    expect(formatCompactNumber(15000)).toBe("15K");
  });

  it("formats billions with B suffix", () => {
    expect(formatCompactNumber(2500000000)).toBe("2.5B");
  });
});

describe("formatDate", () => {
  it("formats ISO date string", () => {
    expect(formatDate("2026-03-15")).toBe("Mar 15, 2026");
  });

  it("formats Date object", () => {
    expect(formatDate(new Date(2026, 2, 15))).toBe("Mar 15, 2026");
  });

  it("formats another date", () => {
    expect(formatDate("2025-12-25")).toBe("Dec 25, 2025");
  });
});
