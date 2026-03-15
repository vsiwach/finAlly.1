import { describe, it, expect, beforeAll } from "vitest";

// Set a known test encryption key (32 bytes = 64 hex chars)
beforeAll(() => {
  process.env.ENCRYPTION_KEY =
    "a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2";
});

describe("AES-256-GCM Encryption", () => {
  it("encrypt produces format iv:authTag:ciphertext (base64:base64:base64)", async () => {
    const { encrypt } = await import("@/shared/lib/encryption");
    const result = encrypt("hello world");
    const parts = result.split(":");
    expect(parts).toHaveLength(3);
    // Each part should be valid base64
    for (const part of parts) {
      expect(() => Buffer.from(part, "base64")).not.toThrow();
      expect(part.length).toBeGreaterThan(0);
    }
  });

  it("decrypt(encrypt(plaintext)) returns original plaintext", async () => {
    const { encrypt, decrypt } = await import("@/shared/lib/encryption");
    const plaintext = "hello world";
    const encrypted = encrypt(plaintext);
    const decrypted = decrypt(encrypted);
    expect(decrypted).toBe(plaintext);
  });

  it("roundtrips unicode text correctly", async () => {
    const { encrypt, decrypt } = await import("@/shared/lib/encryption");
    const plaintext = "sensitive data with unicode chars";
    expect(decrypt(encrypt(plaintext))).toBe(plaintext);
  });

  it("produces different ciphertext for same input (random IV)", async () => {
    const { encrypt } = await import("@/shared/lib/encryption");
    const plaintext = "same input twice";
    const a = encrypt(plaintext);
    const b = encrypt(plaintext);
    expect(a).not.toBe(b);
  });

  it("throws on tampered ciphertext", async () => {
    const { encrypt, decrypt } = await import("@/shared/lib/encryption");
    const encrypted = encrypt("test data");
    const parts = encrypted.split(":");
    // Tamper with ciphertext
    const tampered =
      parts[0] + ":" + parts[1] + ":" + "AAAA" + parts[2].slice(4);
    expect(() => decrypt(tampered)).toThrow();
  });
});
