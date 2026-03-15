import { describe, it, expect, beforeAll } from "vitest";
import { TOTP } from "otpauth";

// Set encryption key for MFA tests
beforeAll(() => {
  process.env.ENCRYPTION_KEY =
    "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2";
});

describe("MFA TOTP", () => {
  it("generateMfaSecret returns secret and otpauth URI", async () => {
    const { generateMfaSecret } = await import("@/features/auth/lib/mfa");
    const result = generateMfaSecret("test@example.com");
    expect(result.secret).toBeDefined();
    expect(typeof result.secret).toBe("string");
    expect(result.secret.length).toBeGreaterThan(0);
    expect(result.uri).toMatch(/^otpauth:\/\/totp\//);
    expect(result.uri).toContain("FinAlly");
    expect(result.uri).toContain("test%40example.com");
  });

  it("verifyMfaCode returns true for valid code", async () => {
    const { generateMfaSecret, verifyMfaCode } = await import(
      "@/features/auth/lib/mfa"
    );
    const { secret } = generateMfaSecret("verify@example.com");

    // Generate a valid code using the same library
    const totp = new TOTP({ secret: TOTP.prototype.secret, issuer: "FinAlly" });
    // We need to use the actual secret to generate a code
    const totpInstance = new TOTP({
      issuer: "FinAlly",
      label: "verify@example.com",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: secret,
    });
    const validCode = totpInstance.generate();

    expect(verifyMfaCode(secret, validCode)).toBe(true);
  });

  it("verifyMfaCode returns false for invalid code", async () => {
    const { generateMfaSecret, verifyMfaCode } = await import(
      "@/features/auth/lib/mfa"
    );
    const { secret } = generateMfaSecret("invalid@example.com");
    // Use a clearly invalid code
    expect(verifyMfaCode(secret, "999999")).toBe(false);
  });
});
