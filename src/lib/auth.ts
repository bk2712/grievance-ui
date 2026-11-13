import { decodeJwt, isTokenExpired } from '@/utils/jwt';
import type { Role, UserResponse } from '@/types/api';

/**
 * Auth token storage and user derivation.
 *
 * WHY localStorage (for now): simplicity for first-cut. TODO: migrate to httpOnly
 * cookie set by backend to protect against XSS. Mark the migration task before
 * going to production.
 */

const TOKEN_KEY = 'ggs.token';
const USER_KEY = 'ggs.user';

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function setStoredUser(user: UserResponse): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getStoredUser(): UserResponse | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserResponse;
  } catch {
    return null;
  }
}

/**
 * Best-effort user resolution: prefers the stored full user object, falls back
 * to decoding the JWT payload (minimal fields only).
 */
export function getUser(): UserResponse | null {
  const stored = getStoredUser();
  if (stored) return stored;
  const token = getToken();
  const payload = decodeJwt(token);
  if (!payload) return null;
  // Minimal reconstruction — may be missing fields. Treat as placeholder until a /me call runs.
  const role = (payload.role ?? payload.roles?.[0] ?? 'CITIZEN') as Role;
  return {
    id: String(payload.userId ?? payload.sub ?? ''),
    email: payload.email ?? String(payload.sub ?? ''),
    firstname: payload.firstName ?? payload.name ?? '',
    lastname: payload.lastName ?? '',
    phone: null,
    city: null,
    state: null,
    role,
    enabled: true,
    createdAt: new Date(0).toISOString(),
  };
}

export function isAuthenticated(): boolean {
  const token = getToken();
  if (!token) return false;
  if (isTokenExpired(token)) {
    clearToken();
    return false;
  }
  return true;
}

export function hasRole(role: Role | Role[]): boolean {
  const user = getUser();
  if (!user) return false;
  const allowed = Array.isArray(role) ? role : [role];
  return allowed.includes(user.role);
}

/** Default landing route per role — used by the login redirect and role guards. */
export function defaultRouteForRole(role: Role): string {
  switch (role) {
    case 'ADMIN':
      return '/admin/dashboard';
    case 'OFFICER':
      return '/officer/dashboard';
    case 'CITIZEN':
    default:
      return '/citizen/dashboard';
  }
}
