import { NextResponse } from 'next/server';
import {
  attachOwnerSessionCookies,
  checkIpRateLimit,
  clearIpAttempts,
  consumeBackupRecoveryCode,
  decryptStoredTotpSecret,
  extractCookieFromHeader,
  getClientIp,
  getOwnerSecurityRecord,
  isAccountLocked,
  isSameOriginRequest,
  recordFailedOwnerAttempt,
  recordIpAttempt,
  recordSecurityEvent,
  saveOwnerSecurityRecord,
  verifyTotpCode,
} from '@/lib/admin-security';
import {
  OWNER_MFA_COOKIE,
  createOwnerSessionToken,
  verifyMfaChallengeToken,
} from '@/lib/owner-token-crypto';

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const ip = getClientIp(request);
  const bucket = `mfa:${ip}`;
  const rate = checkIpRateLimit(bucket);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many 2FA attempts. Wait ${rate.retryAfterSec} seconds.` },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  const mfaCookie = extractCookieFromHeader(request, OWNER_MFA_COOKIE);
  const challenge = verifyMfaChallengeToken(mfaCookie);
  if (!challenge) {
    return NextResponse.json(
      { error: '2FA challenge expired or missing. Please sign in with your password again.' },
      { status: 401 }
    );
  }

  const owner = await getOwnerSecurityRecord();
  if (!owner || challenge.tv !== owner.tokenVersion) {
    return NextResponse.json({ error: 'Authentication state changed. Sign in again.' }, { status: 401 });
  }

  const lock = isAccountLocked(owner);
  if (lock.locked) {
    return NextResponse.json(
      { error: 'Account temporarily locked due to repeated failed attempts.' },
      { status: 423, headers: { 'Retry-After': String(lock.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const code = String(body?.code || '').trim();
    const recoveryCode = String(body?.recoveryCode || '').trim();

    let verifiedMethod: 'totp' | 'recovery' | null = null;
    let nextTotpStep = owner.lastTotpStep;
    let nextRecoveryHashes = owner.recoveryCodeHashes;

    if (recoveryCode) {
      const recovery = await consumeBackupRecoveryCode(owner.recoveryCodeHashes, recoveryCode);
      if (recovery.matched) {
        verifiedMethod = 'recovery';
        nextRecoveryHashes = recovery.remainingHashes;
      }
    } else if (code) {
      const secret = decryptStoredTotpSecret(owner);
      if (!secret) {
        return NextResponse.json({ error: 'Server 2FA decryption configuration error.' }, { status: 500 });
      }
      const totp = verifyTotpCode(secret, code, owner.lastTotpStep);
      if (totp.valid && totp.step !== null) {
        verifiedMethod = 'totp';
        nextTotpStep = totp.step;
      }
    }

    if (!verifiedMethod) {
      recordIpAttempt(bucket);
      const failure = await recordFailedOwnerAttempt(owner);
      await recordSecurityEvent({
        eventType: 'MFA_VERIFICATION_FAILED',
        actorEmail: owner.email,
        request,
        status: 'failure',
        detail: failure.lockedUntil
          ? 'Owner account locked after failed 2FA attempts'
          : `Invalid 2FA verification code (${failure.remainingAttempts} attempt(s) remaining)`,
      });

      if (failure.lockedUntil) {
        return NextResponse.json(
          { error: 'Account locked for 15 minutes after repeated failed attempts.' },
          { status: 423, headers: { 'Retry-After': '900' } }
        );
      }

      return NextResponse.json(
        { error: 'Invalid 6-digit authenticator code or backup code.' },
        { status: 401 }
      );
    }

    const nowIso = new Date().toISOString();
    await saveOwnerSecurityRecord({
      ...owner,
      recoveryCodeHashes: nextRecoveryHashes,
      lastTotpStep: nextTotpStep,
      failedAttempts: 0,
      lockedUntil: null,
      lastLoginAt: nowIso,
    });

    const session = createOwnerSessionToken({
      email: owner.email,
      tokenVersion: owner.tokenVersion,
    });
    if (!session) {
      return NextResponse.json({ error: 'Unable to issue owner session cookie.' }, { status: 500 });
    }

    clearIpAttempts(`login:${ip}`);
    clearIpAttempts(bucket);

    await recordSecurityEvent({
      eventType: 'OWNER_LOGIN_SUCCESS',
      actorEmail: owner.email,
      request,
      status: 'success',
      detail:
        verifiedMethod === 'recovery'
          ? 'Owner signed in using password + single-use backup recovery code'
          : 'Owner signed in using password + TOTP 2FA',
    });

    const res = NextResponse.json(
      { ok: true, redirectTo: '/admin' },
      { headers: { 'Cache-Control': 'no-store, private' } }
    );
    attachOwnerSessionCookies(res, request, session.payload, session.token, session.csrfToken);
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid 2FA payload.' }, { status: 400 });
  }
}
