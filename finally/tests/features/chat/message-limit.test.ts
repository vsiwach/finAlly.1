import { describe, it, expect } from "vitest";
import {
  getMessageCount,
  incrementMessageCount,
  FREE_MESSAGE_LIMIT,
} from "@/features/chat/lib/message-limit";

describe("message-limit", () => {
  it("FREE_MESSAGE_LIMIT is 5", () => {
    expect(FREE_MESSAGE_LIMIT).toBe(5);
  });

  it("getMessageCount returns 0 for new session", () => {
    const count = getMessageCount("new-session-123");
    expect(count).toBe(0);
  });

  it("incrementMessageCount increments and returns new count", () => {
    const sessionId = "test-session-" + Date.now();
    expect(getMessageCount(sessionId)).toBe(0);

    const count1 = incrementMessageCount(sessionId);
    expect(count1).toBe(1);

    const count2 = incrementMessageCount(sessionId);
    expect(count2).toBe(2);

    expect(getMessageCount(sessionId)).toBe(2);
  });
});
