import type { Page } from '@playwright/test';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Fast login via backend API + localStorage injection, with token caching to
 * stay under the backend's rate-limit (5 logins/min/IP in prod).
 *
 * Token cache lives in test-results/token-cache.json, keyed by email.
 * The cache also triggers a short backoff + retry on 429 so transient throttling
 * doesn't fail the whole run.
 */

interface CachedToken {
  token: string;
  user: Record<string, unknown>;
  expiresAt: number;
}

const CACHE_FILE = join(process.cwd(), 'test-results', 'token-cache.json');

function readCache(): Record<string, CachedToken> {
  if (!existsSync(CACHE_FILE)) return {};
  try {
    return JSON.parse(readFileSync(CACHE_FILE, 'utf-8')) as Record<string, CachedToken>;
  } catch {
    return {};
  }
}

function writeCache(c: Record<string, CachedToken>): void {
  mkdirSync(join(process.cwd(), 'test-results'), { recursive: true });
  writeFileSync(CACHE_FILE, JSON.stringify(c, null, 2), 'utf-8');
}

async function fetchLogin(email: string, password: string): Promise<CachedToken> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch('http://localhost:8080/api/v1/user/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      const { token, user, expiresInMs } = (await res.json()) as {
        token: string;
        user: Record<string, unknown>;
        expiresInMs: number;
      };
      return { token, user, expiresAt: Date.now() + expiresInMs - 60_000 };
    }
    if (res.status === 429) {
      const retryAfter = Number(res.headers.get('Retry-After') ?? '12');
      // eslint-disable-next-line no-console
      console.log(`[helpers] rate limited; sleeping ${retryAfter + 1}s`);
      await new Promise((r) => setTimeout(r, (retryAfter + 1) * 1000));
      continue;
    }
    const body = await res.text();
    throw new Error(`login API failed: ${res.status} ${body}`);
  }
  throw new Error('login retries exhausted');
}

export async function login(page: Page, email: string, password: string): Promise<void> {
  const cache = readCache();
  let entry = cache[email];
  if (!entry || entry.expiresAt < Date.now()) {
    entry = await fetchLogin(email, password);
    cache[email] = entry;
    writeCache(cache);
  }

  await page.addInitScript(
    ([t, u]: [string, string]) => {
      localStorage.setItem('ggs.token', t);
      localStorage.setItem('ggs.user', u);
    },
    [entry.token, JSON.stringify(entry.user)],
  );

  const role = String(entry.user.role ?? 'CITIZEN');
  // WHY: staff portal lives on 5174 (admin + officer); citizen portal is on 5173.
  // Each portal's ProtectedRoute only knows its own routes, so we MUST land on the
  // correct origin or the browser gets ERR_CONNECTION_REFUSED / 404.
  const base =
    role === 'ADMIN' || role === 'OFFICER'
      ? 'http://localhost:5174'
      : 'http://localhost:5173';
  const path =
    role === 'ADMIN'
      ? '/admin/dashboard'
      : role === 'OFFICER'
        ? '/officer/dashboard'
        : '/citizen/dashboard';
  await page.goto(`${base}${path}`);
}

/**
 * Portal-aware URL builder — tests can call `url('/admin/users')` and get the right origin
 * based on which portal the path lives in. Falls back to current baseURL if path matches neither.
 */
export function portalUrl(path: string): string {
  if (path.startsWith('/admin') || path.startsWith('/officer')) {
    return `http://localhost:5174${path}`;
  }
  if (path.startsWith('/citizen') || path.startsWith('/register') || path === '/') {
    return `http://localhost:5173${path}`;
  }
  // Auth routes (/login, /verify-email, /verify-otp, /reset-password) exist on BOTH portals;
  // caller passes a full URL in that case.
  return path;
}

/** Invalidate the cached token for an email (e.g. after a role change in the DB). */
export function invalidateToken(email: string): void {
  const cache = readCache();
  delete cache[email];
  writeCache(cache);
}

export async function logout(page: Page): Promise<void> {
  await page.evaluate(() => localStorage.clear());
}

export function timestamp(): string {
  return Date.now().toString();
}
