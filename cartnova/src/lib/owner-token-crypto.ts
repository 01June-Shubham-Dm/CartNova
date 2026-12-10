import 'server-only';
import crypto from 'node:crypto';

export const OWNER_SESSION_COOKIE = 'cn_owner_session';
export const OWNER_CSRF_COOKIE = 'cn_owner_csrf';

const DEFAULT_IDLE_MINUTES = 15;
const ABSOLUTE_MAX_MS = 8 * 60 * 60 * 1000; // 8-hour hard session lifetime
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BCRYPT_HASH_REGEX = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

export function getAuthorizedOwnerEmail(): string | null {
  const raw = process.env.ADMIN_OWNER_EMAIL?.trim().toLowerCase();
  if (!raw || !EMAIL_REGEX.test(raw)) return null;
  return raw;
}

export function isAuthorizedOwnerEmail(email: string | null | undefined): boolean {
  const ownerEmail = getAuthorizedOwnerEmail();
  if (!ownerEmail || !email) return false;
  return email.trim().toLowerCase() === ownerEmail;
}

export function getOwnerPasswordHash(): string | null {
  const raw = process.env.ADMIN_PASSWORD_HASH?.trim();
  if (!raw) return null;
  if (BCRYPT_HASH_REGEX.test(raw)) return raw;
  if (!raw.startsWith('$') && raw.length >= 76 && raw.length <= 84) {
    try {
      const decoded = Buffer.from(raw, 'base64').toString('utf8').trim();
      if (BCRYPT_HASH_REGEX.test(decoded)) return decoded;
    } catch {
      return null;
    }
  }
  return null;
}

export function getIdleTimeoutMs(): number {
  const raw = Number(process.env.ADMIN_IDLE_TIMEOUT_MINUTES);
  const mins = Number.isFinite(raw) && raw >= 0.02 && raw <= 240 ? raw : DEFAULT_IDLE_MINUTES;
  return Math.round(mins * 60 * 1000);
}

export function getSessionSecret(): string | null {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 32) {
    return envSecret;
  }

  // Always fail closed in production if ADMIN_SESSION_SECRET is missing or shorter than 32 chars
  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  // Ephemeral in-memory fallback for non-production local dev only (never persisted to disk)
  const g = globalThis as unknown as { __cartnovaDevSessionSecret?: string };
  if (!g.__cartnovaDevSessionSecret) {
    g.__cartnovaDevSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return g.__cartnovaDevSessionSecret;
}

export function isOwnerAuthConfigured(): {
  configured: boolean;
  hasOwnerEmail: boolean;
  hasPasswordHash: boolean;
  hasSessionSecret: boolean;
  missing: string[];
} {
  const hasOwnerEmail = Boolean(getAuthorizedOwnerEmail());
  const hasPasswordHash = Boolean(getOwnerPasswordHash());
  const rawSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  const hasSessionSecret = Boolean(rawSecret && rawSecret.length >= 32);

  const missing: string[] = [];
  if (!hasOwnerEmail) missing.push('ADMIN_OWNER_EMAIL');
  if (!hasPasswordHash) missing.push('ADMIN_PASSWORD_HASH');
  if (!hasSessionSecret && process.env.NODE_ENV === 'production') {
    missing.push('ADMIN_SESSION_SECRET');
  }

  return {
    configured: hasOwnerEmail && hasPasswordHash && Boolean(getSessionSecret()),
    hasOwnerEmail,
    hasPasswordHash,
    hasSessionSecret: Boolean(getSessionSecret()),
    missing,
  };
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getRevokedSessionMap(): Map<string, number> {
  const g = globalThis as unknown as { __cartnovaRevokedSids?: Map<string, number> };
  if (!g.__cartnovaRevokedSids) {
    g.__cartnovaRevokedSids = new Map<string, number>();
  }
  const now = Date.now();
  for (const [sid, exp] of g.__cartnovaRevokedSids.entries()) {
    if (exp <= now) g.__cartnovaRevokedSids.delete(sid);
  }
  return g.__cartnovaRevokedSids;
}

export function revokeSessionId(sid: string, expMs: number): void {
  if (!sid) return;
  const map = getRevokedSessionMap();
  map.set(sid, expMs);
  if (map.size > 500) {
    const oldestKey = map.keys().next().value;
    if (oldestKey) map.delete(oldestKey);
  }
}

export function isSessionIdRevoked(sid: string): boolean {
  return getRevokedSessionMap().has(sid);
}

function signTokenPayload<T extends object>(payload: T): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyTokenPayload<T extends object>(token: string | undefined | null): T | null {
  if (!token || typeof token !== 'string') return null;
  const secret = getSessionSecret();
  if (!secret) return null;
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  if (!timingSafeEqualStr(sig, expectedSig)) return null;

  try {
    const json = Buffer.from(encoded, 'base64url').toString('utf8');
    return JSON.parse(json) as T;
  } catch {
    return null;
  }
}

export interface OwnerSessionPayload {
  kind: 'owner_session';
  sid: string;
  email: string;
  iat: number;
  lastActivity: number;
  exp: number;
}

export function createOwnerSessionToken(params: {
  email: string;
  sid?: string;
  iat?: number;
  exp?: number;
}): { token: string; csrfToken: string; payload: OwnerSessionPayload } | null {
  const now = Date.now();
  const sid = params.sid || crypto.randomUUID();
  const iat = params.iat ?? now;
  const exp = params.exp ?? iat + ABSOLUTE_MAX_MS;

  const payload: OwnerSessionPayload = {
    kind: 'owner_session',
    sid,
    email: params.email.trim().toLowerCase(),
    iat,
    lastActivity: now,
    exp,
  };

  const token = signTokenPayload(payload);
  const csrfToken = createCsrfToken(sid);
  if (!token || !csrfToken) return null;
  return { token, csrfToken, payload };
}

export function verifyOwnerSessionToken(token: string | undefined | null):
  | { valid: true; payload: OwnerSessionPayload; expiredReason?: never }
  | { valid: false; expiredReason?: 'idle' | 'expired' | 'revoked' | 'invalid'; payload?: never } {
  const payload = verifyTokenPayload<OwnerSessionPayload>(token);
  if (
    !payload ||
    payload.kind !== 'owner_session' ||
    !isAuthorizedOwnerEmail(payload.email) ||
    typeof payload.sid !== 'string' ||
    typeof payload.iat !== 'number' ||
    typeof payload.lastActivity !== 'number' ||
    typeof payload.exp !== 'number'
  ) {
    return { valid: false, expiredReason: 'invalid' };
  }

  if (isSessionIdRevoked(payload.sid)) {
    return { valid: false, expiredReason: 'revoked' };
  }

  const now = Date.now();
  if (now > payload.exp) {
    return { valid: false, expiredReason: 'expired' };
  }
  if (now - payload.lastActivity > getIdleTimeoutMs()) {
    return { valid: false, expiredReason: 'idle' };
  }

  return { valid: true, payload };
}

export function createCsrfToken(sid: string): string | null {
  const secret = getSessionSecret();
  if (!secret || !sid) return null;
  const nonce = crypto.randomBytes(16).toString('hex');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(`csrf:${sid}:${nonce}`)
    .digest('base64url');
  return `${nonce}.${sig}`;
}

export function verifyCsrfToken(token: string | undefined | null, sid: string): boolean {
  if (!token || !sid) return false;
  const secret = getSessionSecret();
  if (!secret) return false;
  const dot = token.indexOf('.');
  if (dot <= 0) return false;
  const nonce = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  if (!nonce || !sig) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`csrf:${sid}:${nonce}`)
    .digest('base64url');
  return timingSafeEqualStr(sig, expected);
}

export function isHttpsOrigin(request: Request): boolean {
  const fwdProto = request.headers.get('x-forwarded-proto');
  if (fwdProto) return fwdProto.split(',')[0].trim().toLowerCase() === 'https';
  try {
    const url = new URL(request.url);
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      return url.protocol === 'https:';
    }
    return url.protocol === 'https:' || process.env.NODE_ENV === 'production';
  } catch {
    return process.env.NODE_ENV === 'production';
  }
}
