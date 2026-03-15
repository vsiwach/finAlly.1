import { describe, it, expect, beforeAll } from "vitest";
import { TOTP, Secret } from "otpauth";

// Set encryption key for MFA tests
beforeAll(() => {
  process.env.ENCRYPTION_KEY =
    "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2";
});

describe("MFA TOTP", () => {
  it("generateMfaSecret returns encrypted secret (not plaintext base32) and otpauth URI", async () => {
    const { generateMfaSecret } = await import("@/features/auth/lib/mfa");
    const result = generateMfaSecret("test@example.com");

    expect(result.secret).toBeDefined();
    expect(typeof result.secret).toBe("string");
    expect(result.secret.length).toBeGreaterThan(0);

    // Secret should be encrypted (iv:authTag:ciphertext format), NOT raw base32
    expect(result.secret).toContain(":");
    const parts = result.secret.split(":");
    expect(parts.length).toBe(3); // iv:authTag:ciphertext

    // URI should still be valid otpauth:// with plaintext secret for QR display
    expect(result.uri).toMatch(/^otpauth:\/\/totp\//);
    expect(result.uri).toContain("FinAlly");
    expect(result.uri).toContain("test%40example.com");
  });

  it("encrypted secret can be decrypted and used for TOTP verification", async () => {
    const { generateMfaSecret } = await import("@/features/auth/lib/mfa");
    const { decrypt } = await import("@/shared/lib/encryption");

    const { secret: encryptedSecret, uri } = generateMfaSecret("roundtrip@example.com");

    // Decrypt the secret -- should yield valid base32
    const decryptedSecret = decrypt(encryptedSecret);
    expect(decryptedSecret).toBeDefined();
    expect(decryptedSecret.length).toBeGreaterThan(0);

    // The decrypted secret should match the secret embedded in the URI
    const uriSecret = new URL(uri).searchParams.get("secret");
    expect(decryptedSecret).toBe(uriSecret);

    // Should be usable as a TOTP secret
    const totp = new TOTP({
      issuer: "FinAlly",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: Secret.fromBase32(decryptedSecret),
    });
    const code = totp.generate();
    expect(code).toMatch(/^\d{6}$/);
  });

  it("verifyMfaCode returns true for valid code with encrypted secret", async () => {
    const { generateMfaSecret, verifyMfaCode } = await import(
      "@/features/auth/lib/mfa"
    );
    const { secret: encryptedSecret, uri } = generateMfaSecret("verify@example.com");

    // Extract plaintext secret from URI to generate a valid code
    const uriSecret = new URL(uri).searchParams.get("secret")!;
    const totp = new TOTP({
      issuer: "FinAlly",
      label: "verify@example.com",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: Secret.fromBase32(uriSecret),
    });
    const validCode = totp.generate();

    // verifyMfaCode should accept encrypted secret and decrypt internally
    expect(verifyMfaCode(encryptedSecret, validCode)).toBe(true);
  });

  it("verifyMfaCode returns false for invalid code", async () => {
    const { generateMfaSecret, verifyMfaCode } = await import(
      "@/features/auth/lib/mfa"
    );
    const { secret: encryptedSecret } = generateMfaSecret("invalid@example.com");
    // Use a clearly invalid code
    expect(verifyMfaCode(encryptedSecret, "999999")).toBe(false);
  });
});
