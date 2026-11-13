/**
 * JWT decoding utilities.
 * WHY: Backend returns a JWT access token. We decode (not verify) the payload client-side
 * only to show user context in the UI (role-based routing, name display). Verification
 * happens server-side on every protected request.
 */

export interface JwtPayload {
  sub?: string;
  userId?: string | number;
  email?: string;
  name?: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  roles?: string[];
  exp?: number;
  iat?: number;
  [key: string]: unknown;
}

/**
 * Decode a JWT without verifying its signature. Returns null on malformed input.
 * WHY: `atob` is sufficient for base64url after replacing url-safe chars.
 */
export function decodeJwt(token: string | null | undefined): JwtPayload | null {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const payloadSegment = parts[1];
    if (!payloadSegment) return null;
    const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = atob(padded);
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

/** True if the token's `exp` claim is in the past. */
export function isTokenExpired(token: string | null | undefined): boolean {
  const payload = decodeJwt(token);
  if (!payload?.exp) return false; // Can't determine — assume valid.
  return payload.exp * 1000 < Date.now();
}

export function getUserIdFromToken(token: string | null | undefined): string | null {
  const payload = decodeJwt(token);
  if (!payload) return null;
  const id = payload.userId ?? payload.sub;
  return id != null ? String(id) : null;
}

export function getUserNameFromToken(token: string | null | undefined): string | null {
  const payload = decodeJwt(token);
  if (!payload) return null;
  return payload.name || payload.firstName || payload.sub || null;
}
