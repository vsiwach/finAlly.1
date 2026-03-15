import { describe, it, expect } from "vitest";

describe("Auth Configuration", () => {
  it("exports handlers, auth, signIn, signOut", async () => {
    const authModule = await import("@/features/auth/lib/auth");
    expect(authModule.handlers).toBeDefined();
    expect(authModule.auth).toBeDefined();
    expect(authModule.signIn).toBeDefined();
    expect(authModule.signOut).toBeDefined();
  });

  it("handlers has GET and POST methods", async () => {
    const { handlers } = await import("@/features/auth/lib/auth");
    expect(handlers.GET).toBeDefined();
    expect(handlers.POST).toBeDefined();
  });
});
