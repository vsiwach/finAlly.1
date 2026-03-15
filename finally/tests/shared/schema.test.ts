import { describe, it, expect } from "vitest";

describe("Auth Database Schema", () => {
  it("exports users table with correct columns", async () => {
    const { users } = await import("@/shared/db/schema/auth");
    expect(users).toBeDefined();

    // Check table has the expected columns
    const columnNames = Object.keys(users);
    expect(columnNames).toContain("id");
    expect(columnNames).toContain("name");
    expect(columnNames).toContain("email");
    expect(columnNames).toContain("emailVerified");
    expect(columnNames).toContain("image");
    expect(columnNames).toContain("mfaSecret");
    expect(columnNames).toContain("mfaEnabled");
    expect(columnNames).toContain("createdAt");
  });

  it("exports accounts table with correct columns", async () => {
    const { accounts } = await import("@/shared/db/schema/auth");
    expect(accounts).toBeDefined();

    const columnNames = Object.keys(accounts);
    expect(columnNames).toContain("userId");
    expect(columnNames).toContain("type");
    expect(columnNames).toContain("provider");
    expect(columnNames).toContain("providerAccountId");
    expect(columnNames).toContain("access_token");
    expect(columnNames).toContain("refresh_token");
  });

  it("exports sessions table with correct columns", async () => {
    const { sessions } = await import("@/shared/db/schema/auth");
    expect(sessions).toBeDefined();

    const columnNames = Object.keys(sessions);
    expect(columnNames).toContain("sessionToken");
    expect(columnNames).toContain("userId");
    expect(columnNames).toContain("expires");
  });
});
