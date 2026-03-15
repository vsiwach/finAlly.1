import { describe, it, expect } from "vitest";
import { getSystemPrompt } from "@/features/chat/lib/system-prompt";

describe("getSystemPrompt", () => {
  it("without checkup includes advocacy rules and tool usage instructions", () => {
    const prompt = getSystemPrompt();

    expect(prompt).toContain("consumer finance advocate");
    expect(prompt).toContain("TOOL USAGE");
    expect(prompt).toContain("searchCfpbKnowledge");
    expect(prompt).toContain("lookupComplaints");
  });

  it("with checkup includes user's score and weak areas", () => {
    const prompt = getSystemPrompt({ score: 42, weakAreas: ["emergency savings", "debt management"] });

    expect(prompt).toContain("42");
    expect(prompt).toContain("emergency savings");
    expect(prompt).toContain("debt management");
  });

  it('contains "NEVER give directive financial advice"', () => {
    const prompt = getSystemPrompt();

    expect(prompt).toMatch(/never.*(?:directive|financial advice)/i);
  });

  it('contains banned phrases: "you should", "I recommend", "you must"', () => {
    const prompt = getSystemPrompt();

    expect(prompt).toContain("you should");
    expect(prompt).toContain("I recommend");
    expect(prompt).toContain("you must");
  });
});
