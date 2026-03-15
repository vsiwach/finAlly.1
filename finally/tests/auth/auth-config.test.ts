import { describe, it, expect, vi } from "vitest";

// Mock next-auth since it tries to import next/server which isn't available in vitest
vi.mock("next-auth", () => {
  return {
    default: (config: Record<string, unknown>) => ({
      handlers: { GET: () => {}, POST: () => {} },
      auth: () => {},
      signIn: () => {},
      signOut: () => {},
      _config: config,
    }),
  };
});

vi.mock("@auth/drizzle-adapter", () => ({
  DrizzleAdapter: () => ({}),
}));

vi.mock("@/shared/db", () => ({
  db: {},
}));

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
