import { TOTP, Secret } from "otpauth";
import QRCode from "qrcode";

const ISSUER = "FinAlly";
const ALGORITHM = "SHA1";
const DIGITS = 6;
const PERIOD = 30;

/**
 * Generate a new MFA TOTP secret for a user.
 * Returns the raw secret (base32) and the otpauth:// URI for QR code generation.
 */
export function generateMfaSecret(email: string): {
  secret: string;
  uri: string;
} {
  const secret = new Secret({ size: 20 });

  const totp = new TOTP({
    issuer: ISSUER,
    label: email,
    algorithm: ALGORITHM,
    digits: DIGITS,
    period: PERIOD,
    secret,
  });

  return {
    secret: secret.base32,
    uri: totp.toString(),
  };
}

/**
 * Verify a 6-digit TOTP code against a secret.
 * Allows 1-step window tolerance (30 seconds before/after).
 */
export function verifyMfaCode(secret: string, code: string): boolean {
  const totp = new TOTP({
    issuer: ISSUER,
    algorithm: ALGORITHM,
    digits: DIGITS,
    period: PERIOD,
    secret: secret,
  });

  // validate returns the time step difference or null if invalid
  // window: 1 allows codes from -30s to +30s
  const delta = totp.validate({ token: code, window: 1 });
  return delta !== null;
}

/**
 * Generate a QR code data URL from an otpauth URI.
 */
export async function generateQrDataUrl(uri: string): Promise<string> {
  return QRCode.toDataURL(uri);
}
