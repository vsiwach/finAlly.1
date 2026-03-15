import { describe, it, expect } from "vitest";
import { generateInsights, type Insight } from "@/features/checkup/lib/insights";

describe("generateInsights", () => {
  it("produces 2-3 insight cards for responses with weak areas", () => {
    // All reverse-coded items answered with high value (3-4) = struggle
    // Reverse-coded: Q3(idx2), Q5(idx4), Q6(idx5), Q7(idx6), Q9(idx8), Q10(idx9)
    // Positive items answered with high value = good
    const responses = [
      4, // Q1 positive - good
      4, // Q2 positive - good
      4, // Q3 reverse - struggle (high raw = low coded)
      4, // Q4 positive - good
      4, // Q5 reverse - struggle
      4, // Q6 reverse - struggle
      4, // Q7 reverse - struggle
      4, // Q8 positive - good
      4, // Q9 reverse - struggle
      4, // Q10 reverse - struggle
    ];
    const score = 35; // low score
    const insights = generateInsights(responses, score);
    expect(insights.length).toBeGreaterThanOrEqual(2);
    expect(insights.length).toBeLessThanOrEqual(3);
  });

  it("each insight has title, description, cfpbArticleQuery, and priority", () => {
    const responses = [0, 0, 4, 0, 4, 4, 4, 0, 4, 4];
    const score = 25;
    const insights = generateInsights(responses, score);

    for (const insight of insights) {
      expect(insight).toHaveProperty("title");
      expect(insight).toHaveProperty("description");
      expect(insight).toHaveProperty("cfpbArticleQuery");
      expect(insight).toHaveProperty("priority");
      expect(typeof insight.title).toBe("string");
      expect(typeof insight.description).toBe("string");
      expect(typeof insight.cfpbArticleQuery).toBe("string");
      expect(typeof insight.priority).toBe("number");
      expect(insight.title.length).toBeGreaterThan(0);
      expect(insight.description.length).toBeGreaterThan(0);
      expect(insight.cfpbArticleQuery.length).toBeGreaterThan(0);
    }
  });

  it("insights are ordered by priority (weakest area first = lowest priority number)", () => {
    // Mix of weak and strong areas
    const responses = [0, 0, 4, 0, 4, 4, 4, 0, 4, 4];
    const score = 25;
    const insights = generateInsights(responses, score);

    for (let i = 1; i < insights.length; i++) {
      expect(insights[i].priority).toBeGreaterThanOrEqual(insights[i - 1].priority);
    }
  });

  it("produces minimal/no insights for all-high coded responses", () => {
    // All positive items high (4), all reverse-coded items low (0)
    // This means the person is doing great everywhere
    const responses = [
      4, // Q1 positive - good (coded 4)
      4, // Q2 positive - good (coded 4)
      0, // Q3 reverse - good (coded 4)
      4, // Q4 positive - good (coded 4)
      0, // Q5 reverse - good (coded 4)
      0, // Q6 reverse - good (coded 4)
      0, // Q7 reverse - good (coded 4)
      4, // Q8 positive - good (coded 4)
      0, // Q9 reverse - good (coded 4)
      0, // Q10 reverse - good (coded 4)
    ];
    const score = 95;
    const insights = generateInsights(responses, score);
    expect(insights.length).toBeLessThanOrEqual(1);
  });

  it("insight descriptions are actionable, not preachy (no 'you should')", () => {
    const responses = [0, 0, 4, 0, 4, 4, 4, 0, 4, 4];
    const score = 25;
    const insights = generateInsights(responses, score);

    for (const insight of insights) {
      expect(insight.description.toLowerCase()).not.toContain("you should");
      expect(insight.description.toLowerCase()).not.toContain("you must");
      expect(insight.description.toLowerCase()).not.toContain("you need to");
    }
  });
});
