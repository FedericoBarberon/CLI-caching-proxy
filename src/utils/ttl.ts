import { getConfig } from "../config.ts";

const HEADER_EXPIRES_AT = "X-Cache-Expires-At";

export function calculateExpiresAt(ttlMs?: number | null): number | null {
  if (ttlMs === null) return null;
  const configTtlSeconds = getConfig().ttl;
  const effectiveTtlMs =
    ttlMs ?? (configTtlSeconds !== null && configTtlSeconds !== undefined ? configTtlSeconds * 1000 : null);
  if (effectiveTtlMs === null) return null;
  return Date.now() + effectiveTtlMs;
}

export function isExpired(expiresAt?: number | null): boolean {
  if (expiresAt === null) return false;
  return expiresAt !== undefined && Date.now() >= expiresAt;
}

export function getExpiresAtFromHeader(response: Response): number | null | undefined {
  const header = response.headers.get(HEADER_EXPIRES_AT);
  if (!header) return undefined;
  if (header === "never") return null;
  return Number(header);
}

