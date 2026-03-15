import { describe, it, expect } from "vitest";
import {
  QUESTIONS,
  AGREEMENT_OPTIONS,
  FREQUENCY_OPTIONS,
} from "@/features/checkup/lib/questions";
import type { Question } from "@/features/checkup/lib/questions";

describe("CFPB Financial Well-Being Questions", () => {
  it("has exactly 10 questions", () => {
    expect(QUESTIONS).toHaveLength(10);
  });

  it("each question has id, text, responseType, and isReverseCoded", () => {
    for (const q of QUESTIONS) {
      expect(q).toHaveProperty("id");
      expect(q).toHaveProperty("text");
      expect(q).toHaveProperty("responseType");
      expect(q).toHaveProperty("isReverseCoded");
      expect(typeof q.id).toBe("number");
      expect(typeof q.text).toBe("string");
      expect(["agreement", "frequency"]).toContain(q.responseType);
      expect(typeof q.isReverseCoded).toBe("boolean");
    }
  });

  it("items 3, 5, 6, 7, 9, 10 are reverse-coded", () => {
    const reverseCoded = QUESTIONS.filter((q) => q.isReverseCoded).map(
      (q) => q.id
    );
    expect(reverseCoded).toEqual([3, 5, 6, 7, 9, 10]);
  });

  it("items 1, 2, 4, 8 are NOT reverse-coded", () => {
    const notReverseCoded = QUESTIONS.filter((q) => !q.isReverseCoded).map(
      (q) => q.id
    );
    expect(notReverseCoded).toEqual([1, 2, 4, 8]);
  });

  it("AGREEMENT_OPTIONS has 5 options from Completely (4) to Not at all (0)", () => {
    expect(AGREEMENT_OPTIONS).toHaveLength(5);
    expect(AGREEMENT_OPTIONS[0]).toEqual({ label: "Completely", value: 4 });
    expect(AGREEMENT_OPTIONS[4]).toEqual({ label: "Not at all", value: 0 });
  });

  it("FREQUENCY_OPTIONS has 5 options from Always (4) to Never (0)", () => {
    expect(FREQUENCY_OPTIONS).toHaveLength(5);
    expect(FREQUENCY_OPTIONS[0]).toEqual({ label: "Always", value: 4 });
    expect(FREQUENCY_OPTIONS[4]).toEqual({ label: "Never", value: 0 });
  });
});

describe("Checkup Database Schema", () => {
  it("checkupResults table schema exports correctly", async () => {
    const { checkupResults } = await import("@/shared/db/schema/checkup");
    expect(checkupResults).toBeDefined();
    // Verify it's a Drizzle table object with the expected column names
    const columns = Object.keys(checkupResults);
    expect(columns).toContain("id");
    expect(columns).toContain("userId");
    expect(columns).toContain("responses");
    expect(columns).toContain("rawScore");
    expect(columns).toContain("irtScore");
    expect(columns).toContain("ageGroup");
    expect(columns).toContain("insights");
    expect(columns).toContain("source");
    expect(columns).toContain("createdAt");
  });

  it("chatConversations and chatMessages table schemas export correctly", async () => {
    const { chatConversations, chatMessages } = await import(
      "@/shared/db/schema/checkup"
    );
    expect(chatConversations).toBeDefined();
    expect(chatMessages).toBeDefined();

    const convCols = Object.keys(chatConversations);
    expect(convCols).toContain("id");
    expect(convCols).toContain("userId");
    expect(convCols).toContain("checkupResultId");
    expect(convCols).toContain("title");

    const msgCols = Object.keys(chatMessages);
    expect(msgCols).toContain("id");
    expect(msgCols).toContain("conversationId");
    expect(msgCols).toContain("role");
    expect(msgCols).toContain("content");
  });
});
