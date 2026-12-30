import "server-only";
import crypto from "crypto";

const QR_PREFIX = "SSUP27:";
const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Ambiguous chars removed

/**
 * Generate a cryptographically random opaque booking token (256 bits).
 * Never encodes PII inside the QR code.
 */
export function generateQrToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

/**
 * Build the payload string rendered into the QR code.
 */
export function buildQrPayload(token: string): string {
  return `${QR_PREFIX}${token}`;
}

/**
 * Extract the raw token from a scanned QR payload or URL.
 */
export function extractQrToken(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith(QR_PREFIX)) {
    const token = trimmed.slice(QR_PREFIX.length).trim();
    return /^[A-Za-z0-9_-]{20,128}$/.test(token) ? token : null;
  }

  // Also support if a URL ticket link containing `?t=<token>` is scanned
  try {
    const url = new URL(trimmed);
    const paramToken = url.searchParams.get("t");
    if (paramToken && /^[A-Za-z0-9_-]{20,128}$/.test(paramToken)) {
      return paramToken;
    }
  } catch {
    // Not a URL — check raw token format
  }

  if (/^[A-Za-z0-9_-]{32,128}$/.test(trimmed)) {
    return trimmed;
  }

  return null;
}

/**
 * Compute SHA-256 hash (with optional server pepper) for database storage.
 */
export function hashQrToken(token: string): string {
  const pepper = process.env.QR_TOKEN_PEPPER ?? "";
  return crypto
    .createHash("sha256")
    .update(`${pepper}:${token}`)
    .digest("hex");
}

/**
 * Generate a human-readable unique booking reference like SSUP27-8K4M-9R2P.
 */
export function generateBookingReference(): string {
  const bytes = crypto.randomBytes(8);
  let part1 = "";
  let part2 = "";
  for (let i = 0; i < 4; i++) {
    part1 += REF_ALPHABET[bytes[i] % REF_ALPHABET.length];
    part2 += REF_ALPHABET[bytes[i + 4] % REF_ALPHABET.length];
  }
  return `SSUP27-${part1}-${part2}`;
}

/**
 * Safely escape CSV cells and neutralize spreadsheet formula injection.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
