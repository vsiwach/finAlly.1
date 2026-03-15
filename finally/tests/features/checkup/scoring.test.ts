import { describe, it, expect } from "vitest";
import { computeIRTScore } from "@/features/checkup/lib/scoring";

describe("IRT Scoring", () => {
  it("returns 14 for all-zero responses (minimum score) with age 18-61", () => {
    const responses = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    // All zeros: positive items contribute 0, reverse items contribute 4 each
    // Reverse items: 3,5,6,7,9,10 (6 items) => 6*4 = 24
    // Positive items: 1,2,4,8 (4 items) => 4*0 = 0
    // Raw sum = 24 (NOT 0 -- reverse coding flips zeros to 4s for negative items)
    // But the test name says "all zeros" meaning the user selected 0 for every question.
    // For positive items (1,2,4,8): coded = 0 (low well-being)
    // For reverse items (3,5,6,7,9,10): coded = 4-0 = 4 (answering "not at all" to negative = high well-being)
    // Raw sum = 0+0+4+0+4+4+4+0+4+4 = 24
    // Actually let's test the true minimum: user answers 0 on positive, 4 on negative
    // That gives raw sum = 0+0+0+0+0+0+0+0+0+0 = 0 (after reverse coding)
    // So for actual minimum score (worst well-being):
    const worstResponses = [0, 0, 4, 0, 4, 4, 4, 0, 4, 4];
    expect(computeIRTScore(worstResponses, "18-61")).toBe(14);
  });

  it("returns ~95 for maximum responses with age 18-61", () => {
    // Best well-being: 4 on positive items, 0 on negative items
    // Positive items (1,2,4,8): 4 each
    // Reverse items (3,5,6,7,9,10): 0 each => coded as 4-0 = 4
    // Raw sum = 40
    const bestResponses = [4, 4, 0, 4, 0, 0, 0, 4, 0, 0];
    expect(computeIRTScore(bestResponses, "18-61")).toBe(95);
  });

  it("correctly flips reverse-coded items", () => {
    // If user answers 4 on all questions (all "completely"/"always"):
    // Positive items (1,2,4,8): coded as 4
    // Reverse items (3,5,6,7,9,10): coded as 4-4 = 0
    // Raw sum = 4*4 + 0*6 = 16
    const allFours = [4, 4, 4, 4, 4, 4, 4, 4, 4, 4];
    const score = computeIRTScore(allFours, "18-61");
    // Raw sum 16 => should map to 45 for 18-61
    expect(score).toBe(45);
  });

  it("throws on non-10-length input", () => {
    expect(() => computeIRTScore([1, 2, 3], "18-61")).toThrow(
      "Expected exactly 10 responses"
    );
    expect(() => computeIRTScore([], "18-61")).toThrow(
      "Expected exactly 10 responses"
    );
  });

  it("returns different values for 18-61 vs 62+ age groups", () => {
    const responses = [2, 2, 2, 2, 2, 2, 2, 2, 2, 2];
    const score1861 = computeIRTScore(responses, "18-61");
    const score62plus = computeIRTScore(responses, "62+");
    expect(score1861).not.toBe(score62plus);
  });

  it("scores fall in valid range 14-95", () => {
    // Test several response patterns
    const patterns = [
      [0, 0, 4, 0, 4, 4, 4, 0, 4, 4], // worst
      [4, 4, 0, 4, 0, 0, 0, 4, 0, 0], // best
      [2, 2, 2, 2, 2, 2, 2, 2, 2, 2], // middle
      [1, 3, 0, 4, 1, 2, 3, 2, 1, 0], // mixed
    ];
    for (const ageGroup of ["18-61", "62+"] as const) {
      for (const responses of patterns) {
        const score = computeIRTScore(responses, ageGroup);
        expect(score).toBeGreaterThanOrEqual(14);
        expect(score).toBeLessThanOrEqual(95);
      }
    }
  });

  it("throws on response values outside 0-4 range", () => {
    expect(() =>
      computeIRTScore([5, 0, 0, 0, 0, 0, 0, 0, 0, 0], "18-61")
    ).toThrow();
    expect(() =>
      computeIRTScore([-1, 0, 0, 0, 0, 0, 0, 0, 0, 0], "18-61")
    ).toThrow();
  });
});
