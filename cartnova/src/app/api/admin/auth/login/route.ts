import { NextResponse } from 'next/server';
import {
  checkIpRateLimit,
  getClientIp,
  getOwnerSecurityRecord,
  isAccountLocked,
  isSameOriginRequest,
  recordFailedOwnerAttempt,
  recordIpAttempt,
  recordSecurityEvent,
  verifyPassword,
} from '@/lib/admin-security';
import {
  OWNER_MFA_COOKIE,
  createMfaChallengeToken,
  getSessionSecret,
  isAuthorizedOwnerEmail,
  isHttpsOrigin,
} from '@/lib/owner-token-crypto';

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  if (!getSessionSecret()) {
    return NextResponse.json(
      { error: 'Server security configuration incomplete (missing ADMIN_SESSION_SECRET).' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const bucket = `login:${ip}`;
  const rate = checkIpRateLimit(bucket);
  if (!rate.allowed) {
    await recordSecurityEvent({
      eventType: 'LOGIN_RATE_LIMITED',
      request,
      status: 'blocked',
      detail: `Rate limit hit from IP (${rate.retryAfterSec}s retry)`,
    });
    return NextResponse.json(
      { error: `Too many login attempts. Please wait ${rate.retryAfterSec} seconds.` },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const submittedEmail = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!isAuthorizedOwnerEmail(submittedEmail)) {
      recordIpAttempt(bucket);
      await recordSecurityEvent({
        eventType: 'LOGIN_BLOCKED_UNAUTHORIZED_EMAIL',
        actorEmail: submittedEmail,
        request,
        status: 'blocked',
        detail: 'Rejected login attempt with non-owner email address',
      });
      return NextResponse.json(
        { error: 'Access denied. Only the authorized website owner may sign in.' },
        { status: 403 }
      );
    }

    const owner = await getOwnerSecurityRecord();
    if (!owner) {
      return NextResponse.json(
        {
          error: 'Owner account setup is not completed yet.',
          setupRequired: true,
        },
        { status: 409 }
      );
    }

    const lock = isAccountLocked(owner);
    if (lock.locked) {
      await recordSecurityEvent({
        eventType: 'LOGIN_LOCKED_ATTEMPT',
        actorEmail: owner.email,
        request,
        status: 'blocked',
        detail: `Login rejected while owner account locked (${lock.retryAfterSec}s left)`,
      });
      return NextResponse.json(
        {
          error: `Account temporarily locked due to repeated failed attempts. Try again in ${Math.ceil(lock.retryAfterSec / 60)} minute(s).`,
        },
        { status: 423, headers: { 'Retry-After': String(lock.retryAfterSec) } }
      );
    }

    const passwordOk = await verifyPassword(password, owner.passwordHash);
    if (!passwordOk) {
      recordIpAttempt(bucket);
      const failure = await recordFailedOwnerAttempt(owner);
      await recordSecurityEvent({
        eventType: 'LOGIN_FAILED_PASSWORD',
        actorEmail: owner.email,
        request,
        status: 'failure',
        detail: failure.lockedUntil
          ? 'Owner account locked after repeated invalid password attempts'
          : `Invalid owner password (${failure.remainingAttempts} attempt(s) left before lockout)`,
      });

      if (failure.lockedUntil) {
        return NextResponse.json(
          { error: 'Too many failed password attempts. Owner account locked for 15 minutes.' },
          { status: 423, headers: { 'Retry-After': '900' } }
        );
      }

      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const challengeToken = createMfaChallengeToken(owner.email, owner.tokenVersion);
    if (!challengeToken) {
      return NextResponse.json({ error: 'Could not initialize 2FA challenge.' }, { status: 500 });
    }

    await recordSecurityEvent({
      eventType: 'LOGIN_PASSWORD_VERIFIED',
      actorEmail: owner.email,
      request,
      status: 'success',
      detail: 'Owner password verified; awaiting 2FA verification',
    });

    const res = NextResponse.json(
      { ok: true, mfaRequired: true },
      { headers: { 'Cache-Control': 'no-store, private' } }
    );
    res.cookies.set(OWNER_MFA_COOKIE, challengeToken, {
      httpOnly: true,
      sameSite: 'strict',
      secure: isHttpsOrigin(request),
      path: '/',
      maxAge: 300, // 5 minutes to complete 2FA
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid login request.' }, { status: 400 });
  }
}
