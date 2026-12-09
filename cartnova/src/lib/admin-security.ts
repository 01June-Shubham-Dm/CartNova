import 'server-only';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import type { NextResponse } from 'next/server';
import { createServiceSupabaseClient } from './supabase/server';
import {
  OWNER_CSRF_COOKIE,
  OWNER_MFA_COOKIE,
  OWNER_SESSION_COOKIE,
  OWNER_SETUP_COOKIE,
  createCsrfToken,
  createOwnerSessionToken,
  decryptSensitiveValue,
  encryptSensitiveValue,
  getAuthorizedOwnerEmail,
  getIdleTimeoutMs,
  getSessionSecret,
  isAuthorizedOwnerEmail,
  isHttpsOrigin,
  timingSafeEqualStr,
  verifyCsrfToken,
  verifyOwnerSessionToken,
  type OwnerSessionPayload,
} from './owner-token-crypto';

const BCRYPT_COST = 12;
const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const ACCOUNT_LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes
const IP_WINDOW_MS = 15 * 60 * 1000;
const IP_MAX_ATTEMPTS = 12;
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
const MAX_LOCAL_AUDIT_ENTRIES = 500;
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export interface OwnerSecurityRecord {
  email: string;
  passwordHash: string;
  totpSecretEnc: string;
  recoveryCodeHashes: string[];
  tokenVersion: number;
  failedAttempts: number;
  lockedUntil: string | null;
  lastTotpStep: number | null;
  resetTokenHash: string | null;
  resetTokenExpiresAt: string | null;
  setupCompletedAt: string;
  lastLoginAt: string | null;
  updatedAt: string;
  source: 'supabase' | 'file' | 'env';
}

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

interface LocalSecurityStore {
  owner: Omit<OwnerSecurityRecord, 'source'> | null;
  auditLogs: SecurityAuditEntry[];
}

const gRate = globalThis as unknown as {
  __cartnovaIpBuckets?: Map<string, number[]>;
};

function getStateFilePath(): string {
  const customPath = process.env.ADMIN_STATE_PATH?.trim();
  if (customPath) return path.resolve(customPath);
  return path.join(process.cwd(), '.owner-security', 'owner-state.json');
}

function readLocalStore(): LocalSecurityStore {
  const filePath = getStateFilePath();
  try {
    if (!fs.existsSync(filePath)) {
      return { owner: null, auditLogs: [] };
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<LocalSecurityStore>;
    return {
      owner: parsed.owner ?? null,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
    };
  } catch {
    return { owner: null, auditLogs: [] };
  }
}

function writeLocalStore(store: LocalSecurityStore): void {
  const filePath = getStateFilePath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 });
  const trimmed: LocalSecurityStore = {
    owner: store.owner,
    auditLogs: store.auditLogs.slice(0, MAX_LOCAL_AUDIT_ENTRIES),
  };
  fs.writeFileSync(filePath, JSON.stringify(trimmed, null, 2), {
    encoding: 'utf8',
    mode: 0o600,
  });
}

function getEnvOwnerBootstrap(): OwnerSecurityRecord | null {
  const hash = process.env.ADMIN_OWNER_PASSWORD_HASH?.trim();
  const totp = process.env.ADMIN_OWNER_TOTP_SECRET?.trim();
  if (!hash || !totp) return null;
  const enc = encryptSensitiveValue(totp);
  if (!enc) return null;
  const nowIso = new Date().toISOString();
  return {
    email: getAuthorizedOwnerEmail(),
    passwordHash: hash,
    totpSecretEnc: enc,
    recoveryCodeHashes: [],
    tokenVersion: 1,
    failedAttempts: 0,
    lockedUntil: null,
    lastTotpStep: null,
    resetTokenHash: null,
    resetTokenExpiresAt: null,
    setupCompletedAt: nowIso,
    lastLoginAt: null,
    updatedAt: nowIso,
    source: 'env',
  };
}

export async function getOwnerSecurityRecord(): Promise<OwnerSecurityRecord | null> {
  const supabase = createServiceSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('owner_security_config')
        .select('*')
        .eq('id', 'owner')
        .maybeSingle();

      if (!error && data) {
        return {
          email: String(data.email || '').trim().toLowerCase(),
          passwordHash: String(data.password_hash),
          totpSecretEnc: String(data.totp_secret_enc),
          recoveryCodeHashes: Array.isArray(data.recovery_code_hashes)
            ? data.recovery_code_hashes.map(String)
            : [],
          tokenVersion: Number(data.token_version || 1),
          failedAttempts: Number(data.failed_attempts || 0),
          lockedUntil: data.locked_until ? String(data.locked_until) : null,
          lastTotpStep:
            data.last_totp_step !== null && data.last_totp_step !== undefined
              ? Number(data.last_totp_step)
              : null,
          resetTokenHash: data.reset_token_hash ? String(data.reset_token_hash) : null,
          resetTokenExpiresAt: data.reset_token_expires_at
            ? String(data.reset_token_expires_at)
            : null,
          setupCompletedAt: String(data.setup_completed_at || new Date().toISOString()),
          lastLoginAt: data.last_login_at ? String(data.last_login_at) : null,
          updatedAt: String(data.updated_at || new Date().toISOString()),
          source: 'supabase',
        };
      }
    } catch {
      // Fallback to local encrypted runtime file if DB table isn't initialized yet
    }
  }

  const local = readLocalStore();
  if (local.owner) {
    return { ...local.owner, source: 'file' };
  }

  return getEnvOwnerBootstrap();
}

export async function saveOwnerSecurityRecord(
  record: Omit<OwnerSecurityRecord, 'source'>
): Promise<boolean> {
  const normalized: Omit<OwnerSecurityRecord, 'source'> = {
    ...record,
    email: getAuthorizedOwnerEmail(),
    updatedAt: new Date().toISOString(),
  };

  let persisted = false;
  const supabase = createServiceSupabaseClient();
  if (supabase) {
    try {
      const { error } = await supabase.from('owner_security_config').upsert(
        {
          id: 'owner',
          email: normalized.email,
          password_hash: normalized.passwordHash,
          totp_secret_enc: normalized.totpSecretEnc,
          recovery_code_hashes: normalized.recoveryCodeHashes,
          token_version: normalized.tokenVersion,
          failed_attempts: normalized.failedAttempts,
          locked_until: normalized.lockedUntil,
          last_totp_step: normalized.lastTotpStep,
          reset_token_hash: normalized.resetTokenHash,
          reset_token_expires_at: normalized.resetTokenExpiresAt,
          setup_completed_at: normalized.setupCompletedAt,
          last_login_at: normalized.lastLoginAt,
          updated_at: normalized.updatedAt,
        },
        { onConflict: 'id' }
      );
      if (!error) persisted = true;
    } catch {
      // Try local state file persistence below
    }
  }

  try {
    const store = readLocalStore();
    store.owner = normalized;
    writeLocalStore(store);
    persisted = true;
  } catch {
    // Persisted if Supabase write succeeded
  }

  return persisted;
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

  const supabase = createServiceSupabaseClient();
  if (supabase) {
    try {
      await supabase.from('security_audit_logs').insert({
        event_type: entry.event_type,
        actor_email: entry.actor_email,
        ip_address: entry.ip_address,
        user_agent: entry.user_agent,
        status: entry.status,
        detail: entry.detail,
        created_at: entry.created_at,
      });
    } catch {
      // Continue writing local audit entry cleanly
    }
  }

  try {
    const store = readLocalStore();
    store.auditLogs.unshift(entry);
    writeLocalStore(store);
  } catch {
    // Non-fatal in read-only runtimes
  }
}

export async function listSecurityAuditLogs(limit = 100): Promise<SecurityAuditEntry[]> {
  const safeLimit = Math.min(200, Math.max(1, limit));
  const supabase = createServiceSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('security_audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(safeLimit);

      if (!error && Array.isArray(data)) {
        return data as SecurityAuditEntry[];
      }
    } catch {
      // Fallback to local store
    }
  }

  const local = readLocalStore();
  return local.auditLogs.slice(0, safeLimit);
}

export function checkIpRateLimit(bucketKey: string): { allowed: boolean; retryAfterSec: number } {
  if (!gRate.__cartnovaIpBuckets) {
    gRate.__cartnovaIpBuckets = new Map<string, number[]>();
  }
  const now = Date.now();
  const timestamps = (gRate.__cartnovaIpBuckets.get(bucketKey) || []).filter(
    (t) => now - t < IP_WINDOW_MS
  );
  if (timestamps.length >= IP_MAX_ATTEMPTS) {
    const oldest = timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + IP_WINDOW_MS - now) / 1000));
    gRate.__cartnovaIpBuckets.set(bucketKey, timestamps);
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function recordIpAttempt(bucketKey: string): void {
  if (!gRate.__cartnovaIpBuckets) {
    gRate.__cartnovaIpBuckets = new Map<string, number[]>();
  }
  const now = Date.now();
  const timestamps = (gRate.__cartnovaIpBuckets.get(bucketKey) || []).filter(
    (t) => now - t < IP_WINDOW_MS
  );
  timestamps.push(now);
  gRate.__cartnovaIpBuckets.set(bucketKey, timestamps);
}

export function clearIpAttempts(bucketKey: string): void {
  gRate.__cartnovaIpBuckets?.delete(bucketKey);
}

export function validatePasswordStrength(password: string): string {
  if (typeof password !== 'string' || password.length < 12) {
    return 'Password must be at least 12 characters long.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must include at least one uppercase letter.';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must include at least one lowercase letter.';
  }
  if (!/\d/.test(password)) {
    return 'Password must include at least one number.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'Password must include at least one special character.';
  }
  return '';
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!password || !hash) return false;
  return bcrypt.compare(password, hash);
}

export function generateBase32Secret(byteLength = 20): string {
  const bytes = crypto.randomBytes(byteLength);
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(input: string): Buffer {
  const clean = input.toUpperCase().replace(/=+$/g, '').replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function computeTotpAtStep(secretBase32: string, step: number): string {
  const key = decodeBase32(secretBase32);
  const counter = Buffer.alloc(8);
  counter.writeBigInt64BE(BigInt(step), 0);
  const hmac = crypto.createHmac('sha1', key).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, '0');
}

export function verifyTotpCode(
  secretBase32: string,
  submittedCode: string,
  lastUsedStep: number | null = null
): { valid: boolean; step: number | null } {
  const normalized = String(submittedCode || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(normalized)) {
    return { valid: false, step: null };
  }

  const currentStep = Math.floor(Date.now() / 1000 / 30);
  for (const offset of [-1, 0, 1]) {
    const candidateStep = currentStep + offset;
    if (lastUsedStep !== null && candidateStep <= lastUsedStep) {
      continue;
    }
    const expected = computeTotpAtStep(secretBase32, candidateStep);
    if (timingSafeEqualStr(normalized, expected)) {
      return { valid: true, step: candidateStep };
    }
  }
  return { valid: false, step: null };
}

export function buildOtpAuthUri(email: string, secretBase32: string): string {
  const issuer = encodeURIComponent('CartNova');
  const label = encodeURIComponent(`CartNova:${email}`);
  return `otpauth://totp/${label}?secret=${secretBase32}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
}

export async function generateBackupRecoveryCodes(): Promise<{
  plainCodes: string[];
  hashes: string[];
}> {
  const plainCodes: string[] = [];
  const hashes: string[] = [];
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let i = 0; i < 8; i++) {
    const rawBytes = crypto.randomBytes(8);
    let code = '';
    for (let j = 0; j < 8; j++) {
      if (j === 4) code += '-';
      code += alphabet[rawBytes[j] % alphabet.length];
    }
    plainCodes.push(code);
    hashes.push(await bcrypt.hash(code.replace(/-/g, ''), 10));
  }
  return { plainCodes, hashes };
}

export async function consumeBackupRecoveryCode(
  hashes: string[],
  inputCode: string
): Promise<{ matched: boolean; remainingHashes: string[] }> {
  const clean = String(inputCode || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (clean.length < 6) {
    return { matched: false, remainingHashes: hashes };
  }

  for (let i = 0; i < hashes.length; i++) {
    const ok = await bcrypt.compare(clean, hashes[i]);
    if (ok) {
      const remainingHashes = [...hashes.slice(0, i), ...hashes.slice(i + 1)];
      return { matched: true, remainingHashes };
    }
  }
  return { matched: false, remainingHashes: hashes };
}

export async function recordFailedOwnerAttempt(record: OwnerSecurityRecord): Promise<{
  lockedUntil: string | null;
  remainingAttempts: number;
}> {
  const nextCount = Number(record.failedAttempts || 0) + 1;
  const shouldLock = nextCount >= MAX_FAILED_LOGIN_ATTEMPTS;
  const lockedUntil = shouldLock ? new Date(Date.now() + ACCOUNT_LOCKOUT_MS).toISOString() : null;

  await saveOwnerSecurityRecord({
    ...record,
    failedAttempts: shouldLock ? 0 : nextCount,
    lockedUntil,
  });

  return {
    lockedUntil,
    remainingAttempts: shouldLock ? 0 : Math.max(0, MAX_FAILED_LOGIN_ATTEMPTS - nextCount),
  };
}

export function isAccountLocked(record: OwnerSecurityRecord): {
  locked: boolean;
  retryAfterSec: number;
} {
  if (!record.lockedUntil) return { locked: false, retryAfterSec: 0 };
  const unlockMs = Date.parse(record.lockedUntil);
  if (!Number.isFinite(unlockMs) || Date.now() >= unlockMs) {
    return { locked: false, retryAfterSec: 0 };
  }
  return {
    locked: true,
    retryAfterSec: Math.max(1, Math.ceil((unlockMs - Date.now()) / 1000)),
  };
}

export function generatePasswordResetToken(): { rawToken: string; tokenHash: string; expiresAt: string } {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString();
  return { rawToken, tokenHash, expiresAt };
}

export function verifyPasswordResetToken(rawToken: string, storedHash: string | null, expiresAt: string | null): boolean {
  if (!rawToken || !storedHash || !expiresAt) return false;
  if (Date.now() > Date.parse(expiresAt)) return false;
  const candidateHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  return timingSafeEqualStr(candidateHash, storedHash);
}

export function attachOwnerSessionCookies(
  response: NextResponse,
  request: Request,
  payload: OwnerSessionPayload,
  sessionToken: string,
  csrfToken: string
): void {
  const secure = isHttpsOrigin(request);
  const idleMaxAgeSec = Math.floor(getIdleTimeoutMs() / 1000);

  response.cookies.set(OWNER_SESSION_COOKIE, sessionToken, {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: idleMaxAgeSec,
  });

  response.cookies.set(OWNER_CSRF_COOKIE, csrfToken, {
    httpOnly: false, // Readable by owner admin SPA to send in x-csrf-token header
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: idleMaxAgeSec,
  });

  // Clear temporary login step cookies cleanly
  response.cookies.set(OWNER_MFA_COOKIE, '', { httpOnly: true, sameSite: 'strict', secure, path: '/', maxAge: 0 });
  response.cookies.set(OWNER_SETUP_COOKIE, '', { httpOnly: true, sameSite: 'strict', secure, path: '/', maxAge: 0 });
}

export function refreshSessionSlideCookies(
  response: NextResponse,
  request: Request,
  payload: OwnerSessionPayload
): void {
  const refreshed = createOwnerSessionToken({
    email: payload.email,
    tokenVersion: payload.tv,
    sid: payload.sid,
    iat: payload.iat,
    exp: payload.exp,
  });
  if (!refreshed) return;
  const secure = isHttpsOrigin(request);
  const idleMaxAgeSec = Math.floor(getIdleTimeoutMs() / 1000);

  response.cookies.set(OWNER_SESSION_COOKIE, refreshed.token, {
    httpOnly: true,
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: idleMaxAgeSec,
  });

  // Preserve existing valid CSRF token so concurrent requests never race
  const existingCsrf = extractCookieFromHeader(request, OWNER_CSRF_COOKIE);
  const stableCsrf =
    existingCsrf && verifyCsrfToken(existingCsrf, payload.sid)
      ? existingCsrf
      : refreshed.csrfToken;
  response.cookies.set(OWNER_CSRF_COOKIE, stableCsrf, {
    httpOnly: false,
    sameSite: 'strict',
    secure,
    path: '/',
    maxAge: idleMaxAgeSec,
  });
}

export function clearOwnerAuthCookies(response: NextResponse, request: Request): void {
  const secure = isHttpsOrigin(request);
  for (const [name, httpOnly] of [
    [OWNER_SESSION_COOKIE, true],
    [OWNER_MFA_COOKIE, true],
    [OWNER_SETUP_COOKIE, true],
    [OWNER_CSRF_COOKIE, false],
  ] as const) {
    response.cookies.set(name, '', {
      httpOnly,
      sameSite: 'strict',
      secure,
      path: '/',
      maxAge: 0,
    });
  }
}

export function extractCookieFromHeader(request: Request, cookieName: string): string | undefined {
  const raw = request.headers.get('cookie');
  if (!raw) return undefined;
  const parts = raw.split(';');
  for (const part of parts) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const k = part.slice(0, eq).trim();
    if (k === cookieName) {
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

export async function validateOwnerSessionFromRequest(request?: Request): Promise<
  | { valid: true; session: OwnerSessionPayload; owner: OwnerSecurityRecord; refreshedCookie?: { token: string; csrfToken: string; payload: OwnerSessionPayload } }
  | { valid: false; reason: string; status: number }
> {
  let sessionToken: string | undefined;
  if (request) {
    sessionToken = extractCookieFromHeader(request, OWNER_SESSION_COOKIE);
  } else {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    sessionToken = cookieStore.get(OWNER_SESSION_COOKIE)?.value;
  }

  if (!getSessionSecret()) {
    return { valid: false, reason: 'Server authentication secret not configured', status: 503 };
  }

  const verified = verifyOwnerSessionToken(sessionToken);
  if (!verified.valid) {
    const msg =
      verified.expiredReason === 'idle'
        ? 'Session expired due to inactivity. Please log in again.'
        : 'Authentication required';
    return { valid: false, reason: msg, status: 401 };
  }

  const owner = await getOwnerSecurityRecord();
  if (!owner || !isAuthorizedOwnerEmail(owner.email)) {
    return { valid: false, reason: 'Owner security profile not initialized', status: 401 };
  }

  if (verified.payload.tv !== owner.tokenVersion) {
    return { valid: false, reason: 'Session revoked. Please sign in again.', status: 401 };
  }

  const lock = isAccountLocked(owner);
  if (lock.locked) {
    return { valid: false, reason: 'Owner account is temporarily locked.', status: 423 };
  }

  const refreshed = createOwnerSessionToken({
    email: owner.email,
    tokenVersion: owner.tokenVersion,
    sid: verified.payload.sid,
    iat: verified.payload.iat,
    exp: verified.payload.exp,
  });

  return {
    valid: true,
    session: verified.payload,
    owner,
    refreshedCookie: refreshed ?? undefined,
  };
}

export function decryptStoredTotpSecret(record: OwnerSecurityRecord): string | null {
  return decryptSensitiveValue(record.totpSecretEnc);
}

export function encryptTotpSecret(secret: string): string | null {
  return encryptSensitiveValue(secret);
}

export function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return '***';
  const [user, domain] = parts;
  if (user.length <= 2) return `${user[0] || '*'}***@${domain}`;
  return `${user.slice(0, 2)}${'*'.repeat(Math.min(6, user.length - 2))}@${domain}`;
}

export function regenerateCsrfForSid(sid: string): string | null {
  return createCsrfToken(sid);
}
