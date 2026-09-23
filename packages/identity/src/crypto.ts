// Small helpers for the request signing the Neuro Agent API expects. Every signed
// request is an HMAC-SHA256 over a colon separated message, Base64 encoded, keyed with
// either the account password, the key password or the API secret depending on the call.
import { createHmac, randomBytes } from "node:crypto";

/// Base64(HMAC-SHA256(key = UTF8(secret), data = UTF8(message))).
export function hmacBase64(secret: string, message: string): string {
  return createHmac("sha256", Buffer.from(secret, "utf8")).update(Buffer.from(message, "utf8")).digest("base64");
}

/// A fresh nonce for one request: 32 random bytes, Base64 encoded. Never reuse one.
export function freshNonce(): string {
  return randomBytes(32).toString("base64");
}

/// Joins message parts with ":" exactly as the API documents, no extra whitespace.
export function joinMessage(...parts: string[]): string {
  return parts.join(":");
}
