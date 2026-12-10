import 'server-only';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import {
  OWNER_CSRF_COOKIE,
  OWNER_SESSION_COOKIE,
  type OwnerSessionPayload,
  createCsrfToken,
  createOwnerSessionToken,
  getAuthorizedOwnerEmail,
  getIdleTimeoutMs,
  getOwnerPasswordHash,
  isAuthorizedOwnerEmail,
  isHttpsOrigin,
  isOwnerAuthConfigured,
  timingSafeEqualStr,
  verifyCsrfToken,
  verifyOwnerSessionToken,
} from './owner-token-crypto';

export interface SecurityAuditEntry {
  id: string;
  event_type: string;
  actor_email: string;
  ip_address: string;
  user_agent: string;
  status: 'success' | 'failure' | 'blocked';
  detail: string;
  created_at: string;
}

interface RateBucket {
  attempts: number[];
  lockedUntil: number | null;
}

interface SecurityRuntimeState {
  rateBuckets: Map<string, RateBucket>;
  auditLogs: SecurityAuditEntry[];
  lastLoginAt: string | null;
}

const RATE_WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS_PER_WINDOW = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;
const MAX_AUDIT_LOGS = 200;

function getRuntimeState(): SecurityRuntimeState {
  const g = globalThis as unknown as { __cartnovaOwnerSecurityState?: SecurityRuntimeState };
  if (!g.__cartnovaOwnerSecurityState) {
    g.__cartnovaOwnerSecurityState = {
      rateBuckets: new Map<string, RateBucket>(),
      auditLogs: [],
      lastLoginAt: null,
    };
  }
  return g.__cartnovaOwnerSecurityState;
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  if (fwd) {
    const first = fwd.split(',')[0].trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim().slice(0, 64);
  return 'local-or-unknown';
}

export function getSafeUserAgent(request: Request): string {
  return (request.headers.get('user-agent') || '').slice(0, 180);
}

export function checkLoginRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const { rateBuckets } = getRuntimeState();
  const bucket = rateBuckets.get(key);
  if (!bucket) return { allowed: true, retryAfterSec: 0 };

  const now = Date.now();
  if (bucket.lockedUntil && bucket.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.lockedUntil - now) / 1000)),
    };
  }

  if (bucket.lockedUntil && bucket.lockedUntil <= now) {
    bucket.lockedUntil = null;
    bucket.attempts = [];
  }

  bucket.attempts = bucket.attempts.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (bucket.attempts.length >= MAX_ATTEMPTS_PER_WINDOW) {
    bucket.lockedUntil = now + LOCKOUT_DURATION_MS;
    rateBuckets.set(key, bucket);
    return {
      allowed: false,
      retryAfterSec: Math.ceil(LOCKOUT_DURATION_MS / 1000),
    };
  }

  rateBuckets.set(key, bucket);
  return { allowed: true, retryAfterSec: 0 };
}

export function recordFailedLoginAttempt(key: string): {
  locked: boolean;
  remainingAttempts: number;
  retryAfterSec: number;
} {
  const { rateBuckets } = getRuntimeState();
  const now = Date.now();
  const existing = rateBuckets.get(key) ?? { attempts: [], lockedUntil: null };
  existing.attempts = existing.attempts.filter((ts) => now - ts < RATE_WINDOW_MS);
  existing.attempts.push(now);

  if (existing.attempts.length >= MAX_ATTEMPTS_PER_WINDOW) {
    existing.lockedUntil = now + LOCKOUT_DURATION_MS;
    rateBuckets.set(key, existing);
    return {
      locked: true,
      remainingAttempts: 0,
      retryAfterSec: Math.ceil(LOCKOUT_DURATION_MS / 1000),
    };
  }

  rateBuckets.set(key, existing);
  return {
    locked: false,
    remainingAttempts: Math.max(0, MAX_ATTEMPTS_PER_WINDOW - existing.attempts.length),
    retryAfterSec: 0,
  };
}

export function clearRateLimitBucket(key: string): void {
  getRuntimeState().rateBuckets.delete(key);
}

export async function verifyOwnerPassword(password: string): Promise<boolean> {
  const hash = getOwnerPasswordHash();
  if (!password || !hash) return false;
  return bcrypt.compare(password, hash);
}

export function recordSuccessfulOwnerLogin(): void {
  getRuntimeState().lastLoginAt = new Date().toISOString();
}

export function getLastOwnerLoginAt(): string | null {
  return getRuntimeState().lastLoginAt;
}

export async function recordSecurityEvent(params: {
  eventType: string;
  actorEmail?: string;
  request?: Request;
  status: 'success' | 'failure' | 'blocked';
  detail?: string;
}): Promise<void> {
  const sanitizedDetail = String(params.detail || '')
    .replace(/password\s*[:=]\s*\S+/gi, 'password=[REDACTED]')
    .replace(/token\s*[:=]\s*\S+/gi, 'token=[REDACTED]')
    .replace(/secret\s*[:=]\s*\S+/gi, 'secret=[REDACTED]')
    .slice(0, 240);

  const entry: SecurityAuditEntry = {
    id: crypto.randomUUID(),
    event_type: params.eventType.slice(0, 64),
    actor_email: String(params.actorEmail || '').trim().toLowerCase().slice(0, 120),
    ip_address: params.request ? getClientIp(params.request) : 'server',
    user_agent: params.request ? getSafeUserAgent(params.request) : '',
    status: params.status,
    detail: sanitizedDetail,
    created_at: new Date().toISOString(),
  };

  const state = getRuntimeState();
  state.auditLogs.unshift(entry);
  if (state.auditLogs.length > MAX_AUDIT_LOGS) {
    state.auditLogs.length = MAX_AUDIT_LOGS;
  }
}

export async function listSecurityAuditLogs(limit = 100): Promise<SecurityAuditEntry[]> {
  const safeLimit = Math.min(MAX_AUDIT_LOGS, Math.max(1, limit));
  return getRuntimeState().auditLogs.slice(0, safeLimit);
}

export function extractCookieFromHeader(request: Request, cookieName: string): string | undefined {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const name = part.slice(0, eq).trim();
    if (name === cookieName) {
      try {
        return decodeURIComponent(part.slice(eq + 1).trim());
      } catch {
        return part.slice(eq + 1).trim();
      }
    }
  }
  return undefined;
}

export function isSameOriginRequest(request: Request): boolean {
  const hostHeader = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!hostHeader) return true;
  const expectedHost = hostHeader.split(',')[0].trim().toLowerCase();

  const origin = request.headers.get('origin');
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get('referer');
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  return true;
}

export function verifyRequestCsrf(request: Request, sid: string): boolean {
  if (!isSameOriginRequest(request)) return false;
  const headerToken = request.headers.get('x-csrf-token');
  const cookieToken = extractCookieFromHeader(request, OWNER_CSRF_COOKIE);
  if (!headerToken || !cookieToken) return false;
  if (!timingSafeEqualStr(headerToken, cookieToken)) return false;
  return verifyCsrfToken(headerToken, sid);
}

export function attachOwnerSessionCookies(
  response: NextResponse,
  request: Request,
  tokens: { token: string; csrfToken: string }
): void {
  const secure = isHttpsOrigin(request);
  const idleMaxAgeSec = Math.max(2, Math.floor(getIdleTimeoutMs() / 1000));

  response.cookies.set(OWNER_SESSION_COOKIE, tokens.token, {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: idleMaxAgeSec,
  });

  response.cookies.set(OWNER_CSRF_COOKIE, tokens.csrfToken, {
    httpOnly: false, // Read by authenticated adminFetch helper for double-submit CSRF header
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: idleMaxAgeSec,
  });
}

export function refreshSessionSlideCookies(
  response: NextResponse,
  request: Request,
  existing: OwnerSessionPayload
): void {
  const refreshed = createOwnerSessionToken({
    email: existing.email,
    sid: existing.sid,
    iat: existing.iat,
    exp: existing.exp,
  });
  if (!refreshed) return;

  const existingCsrf = extractCookieFromHeader(request, OWNER_CSRF_COOKIE);
  const csrfToken =
    existingCsrf && verifyCsrfToken(existingCsrf, existing.sid)
      ? existingCsrf
      : createCsrfToken(existing.sid) || refreshed.csrfToken;

  attachOwnerSessionCookies(response, request, {
    token: refreshed.token,
    csrfToken,
  });
}

export function clearOwnerAuthCookies(response: NextResponse, request?: Request): void {
  const secure = request ? isHttpsOrigin(request) : process.env.NODE_ENV === 'production';
  response.cookies.set(OWNER_SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: 0,
  });
  response.cookies.set(OWNER_CSRF_COOKIE, '', {
    httpOnly: false,
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: 0,
  });
}

export async function validateOwnerSessionFromRequest(request?: Request): Promise<
  | { valid: true; session: OwnerSessionPayload; ownerEmail: string }
  | { valid: false; reason: string; status: number }
> {
  const authConfig = isOwnerAuthConfigured();
  if (!authConfig.configured) {
    return {
      valid: false,
      reason: 'Owner admin authentication environment variables are not configured.',
      status: 503,
    };
  }

  let sessionToken: string | undefined;
  if (request) {
    sessionToken = extractCookieFromHeader(request, OWNER_SESSION_COOKIE);
  } else {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    sessionToken = cookieStore.get(OWNER_SESSION_COOKIE)?.value;
  }

  const verified = verifyOwnerSessionToken(sessionToken);
  if (!verified.valid) {
    const msg =
      verified.expiredReason === 'idle' || verified.expiredReason === 'expired'
        ? 'Session expired due to inactivity. Please log in again.'
        : verified.expiredReason === 'revoked'
          ? 'Session signed out. Please sign in again.'
          : 'Authentication required';
    return { valid: false, reason: msg, status: 401 };
  }

  const ownerEmail = getAuthorizedOwnerEmail();
  if (!ownerEmail || !isAuthorizedOwnerEmail(verified.payload.email)) {
    return { valid: false, reason: 'Unauthorized admin session.', status: 401 };
  }

  return {
    valid: true,
    session: verified.payload,
    ownerEmail,
  };
}
