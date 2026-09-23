// Helpers for sending contract data as JSON. Solidity uint256 values arrive as bigint,
// which JSON.stringify cannot handle, so they are written as decimal strings.
import type { Response } from "express";

/// Recursively converts bigint values to strings so the object can be serialised.
export function toJsonSafe(value: unknown): unknown {
  if (typeof value === "bigint") return value.toString();
  if (Array.isArray(value)) return value.map(toJsonSafe);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toJsonSafe(v)]));
  }
  return value;
}

/// Sends a JSON response with bigints converted.
export function sendJson(res: Response, status: number, body: unknown): void {
  res.status(status).json(toJsonSafe(body));
}
