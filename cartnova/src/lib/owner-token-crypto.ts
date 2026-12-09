import 'server-only';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const OWNER_SESSION_COOKIE = 'cn_owner_session';
export const OWNER_MFA_COOKIE = 'cn_owner_mfa';
export const OWNER_CSRF_COOKIE = 'cn_owner_csrf';
export const OWNER_SETUP_COOKIE = 'cn_owner_setup';

const DEFAULT_IDLE_MINUTES = 15;
const ABSOLUTE_MAX_MS = 8 * 60 * 60 * 1000; // 8 hours hard cap
const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const SETUP_DRAFT_TTL_MS = 10 * 60 * 1000; // 10 minutes

export function getAuthorizedOwnerEmail(): string {
  return (process.env.ADMIN_OWNER_EMAIL || 'shubhammarketing20@gmail.com').trim().toLowerCase();
}

export function isAuthorizedOwnerEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === getAuthorizedOwnerEmail();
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

  // Fail closed in production when ADMIN_SESSION_SECRET is missing or weak
  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  // Non-production local development only: generate and persist an ephemeral random key per workspace
  const g = globalThis as unknown as { __cartnovaDevSessionSecret?: string };
  if (g.__cartnovaDevSessionSecret) return g.__cartnovaDevSessionSecret;

  const keyDir = path.join(process.cwd(), '.owner-security');
  const keyFile = path.join(keyDir, 'dev-session.key');
  try {
    if (fs.existsSync(keyFile)) {
      const existing = fs.readFileSync(keyFile, 'utf8').trim();
      if (existing.length >= 32) {
        g.__cartnovaDevSessionSecret = existing;
        return existing;
      }
    }
    fs.mkdirSync(keyDir, { recursive: true, mode: 0o700 });
    const fresh = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(keyFile, fresh, { encoding: 'utf8', mode: 0o600 });
    g.__cartnovaDevSessionSecret = fresh;
    return fresh;
  } catch {
    const fallback = crypto.randomBytes(32).toString('hex');
    g.__cartnovaDevSessionSecret = fallback;
    return fallback;
  }
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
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
  mfa: true;
  tv: number;
  iat: number;
  lastActivity: number;
  exp: number;
}

export interface MfaChallengePayload {
  kind: 'mfa_challenge';
  email: string;
  tv: number;
  nonce: string;
  iat: number;
  exp: number;
}

export interface SetupDraftPayload {
  kind: 'setup_draft';
  email: string;
  totpSecret: string;
  iat: number;
  exp: number;
}

export function createOwnerSessionToken(params: {
  email: string;
  tokenVersion: number;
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
    mfa: true,
    tv: params.tokenVersion,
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
  | { valid: false; expiredReason?: 'idle' | 'expired' | 'invalid'; payload?: never } {
  const payload = verifyTokenPayload<OwnerSessionPayload>(token);
  if (
    !payload ||
    payload.kind !== 'owner_session' ||
    payload.mfa !== true ||
    !isAuthorizedOwnerEmail(payload.email) ||
    typeof payload.sid !== 'string' ||
    typeof payload.tv !== 'number' ||
    typeof payload.lastActivity !== 'number' ||
    typeof payload.exp !== 'number'
  ) {
    return { valid: false, expiredReason: 'invalid' };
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

export function createMfaChallengeToken(email: string, tokenVersion: number): string | null {
  const now = Date.now();
  return signTokenPayload<MfaChallengePayload>({
    kind: 'mfa_challenge',
    email: email.trim().toLowerCase(),
    tv: tokenVersion,
    nonce: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp: now + MFA_CHALLENGE_TTL_MS,
  });
}

export function verifyMfaChallengeToken(token: string | undefined | null): MfaChallengePayload | null {
  const payload = verifyTokenPayload<MfaChallengePayload>(token);
  if (
    !payload ||
    payload.kind !== 'mfa_challenge' ||
    !isAuthorizedOwnerEmail(payload.email) ||
    Date.now() > payload.exp
  ) {
    return null;
  }
  return payload;
}

export function createSetupDraftToken(email: string, totpSecret: string): string | null {
  const now = Date.now();
  return signTokenPayload<SetupDraftPayload>({
    kind: 'setup_draft',
    email: email.trim().toLowerCase(),
    totpSecret,
    iat: now,
    exp: now + SETUP_DRAFT_TTL_MS,
  });
}

export function verifySetupDraftToken(token: string | undefined | null): SetupDraftPayload | null {
  const payload = verifyTokenPayload<SetupDraftPayload>(token);
  if (
    !payload ||
    payload.kind !== 'setup_draft' ||
    !isAuthorizedOwnerEmail(payload.email) ||
    !payload.totpSecret ||
    Date.now() > payload.exp
  ) {
    return null;
  }
  return payload;
}

export function createCsrfToken(sid: string): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;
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

export function encryptSensitiveValue(plaintext: string): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  const key = crypto.createHash('sha256').update(`aes-key:${secret}`).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptSensitiveValue(ciphertext: string): string | null {
  const secret = getSessionSecret();
  if (!secret || !ciphertext) return null;
  const parts = ciphertext.split('.');
  if (parts.length !== 3) return null;
  try {
    const key = crypto.createHash('sha256').update(`aes-key:${secret}`).digest();
    const iv = Buffer.from(parts[0], 'base64url');
    const tag = Buffer.from(parts[1], 'base64url');
    const data = Buffer.from(parts[2], 'base64url');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}

export function isHttpsOrigin(request: Request): boolean {
  const fwdProto = request.headers.get('x-forwarded-proto');
  if (fwdProto) return fwdProto.split(',')[0].trim() === 'https';
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return process.env.NODE_ENV === 'production';
  }
}
