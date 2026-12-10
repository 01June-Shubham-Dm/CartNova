import { NextResponse } from 'next/server';
import {
  attachOwnerSessionCookies,
  checkLoginRateLimit,
  clearRateLimitBucket,
  getClientIp,
  isSameOriginRequest,
  recordFailedLoginAttempt,
  recordSecurityEvent,
  recordSuccessfulOwnerLogin,
  verifyOwnerPassword,
} from '@/lib/admin-security';
import {
  createOwnerSessionToken,
  isAuthorizedOwnerEmail,
  isOwnerAuthConfigured,
} from '@/lib/owner-token-crypto';

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const config = isOwnerAuthConfigured();
  if (!config.configured) {
    return NextResponse.json(
      { error: 'Admin authentication is not configured on the server.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const ipBucket = `login:ip:${ip}`;
  const ipRate = checkLoginRateLimit(ipBucket);
  if (!ipRate.allowed) {
    await recordSecurityEvent({
      eventType: 'LOGIN_RATE_LIMITED',
      request,
      status: 'blocked',
      detail: `Rate limit hit from IP (${ipRate.retryAfterSec}s retry)`,
    });
    return NextResponse.json(
      { error: `Too many login attempts. Please try again in ${ipRate.retryAfterSec} seconds.` },
      { status: 429, headers: { 'Retry-After': String(ipRate.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const submittedEmail = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (!isAuthorizedOwnerEmail(submittedEmail)) {
      const ipFailure = recordFailedLoginAttempt(ipBucket);
      await recordSecurityEvent({
        eventType: 'LOGIN_BLOCKED_UNAUTHORIZED_EMAIL',
        actorEmail: submittedEmail,
        request,
        status: 'blocked',
        detail: 'Rejected login attempt with unauthorized email address',
      });
      if (ipFailure.locked) {
        return NextResponse.json(
          { error: 'Too many failed login attempts. Please try again later.' },
          { status: 429, headers: { 'Retry-After': String(ipFailure.retryAfterSec) } }
        );
      }
      return NextResponse.json(
        { error: 'Access denied. Only the authorized website owner may sign in.' },
        { status: 403 }
      );
    }

    const ownerBucket = 'login:owner';
    const ownerRate = checkLoginRateLimit(ownerBucket);
    if (!ownerRate.allowed) {
      await recordSecurityEvent({
        eventType: 'LOGIN_OWNER_LOCKED_ATTEMPT',
        actorEmail: submittedEmail,
        request,
        status: 'blocked',
        detail: `Owner login temporarily locked (${ownerRate.retryAfterSec}s remaining)`,
      });
      return NextResponse.json(
        {
          error: `Too many failed password attempts. Please try again in ${Math.ceil(ownerRate.retryAfterSec / 60)} minute(s).`,
        },
        { status: 429, headers: { 'Retry-After': String(ownerRate.retryAfterSec) } }
      );
    }

    const passwordOk = await verifyOwnerPassword(password);
    if (!passwordOk) {
      const ipFailure = recordFailedLoginAttempt(ipBucket);
      const ownerFailure = recordFailedLoginAttempt(ownerBucket);
      await recordSecurityEvent({
        eventType: 'LOGIN_FAILED_PASSWORD',
        actorEmail: submittedEmail,
        request,
        status: 'failure',
        detail: ownerFailure.locked || ipFailure.locked
          ? 'Blocked login attempts after repeated wrong passwords'
          : `Invalid owner password (${ownerFailure.remainingAttempts} attempt(s) left)`,
      });

      if (ownerFailure.locked || ipFailure.locked) {
        const retryAfter = Math.max(ownerFailure.retryAfterSec, ipFailure.retryAfterSec, 900);
        return NextResponse.json(
          { error: 'Too many failed password attempts. Please wait 15 minutes before retrying.' },
          { status: 429, headers: { 'Retry-After': String(retryAfter) } }
        );
      }

      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const session = createOwnerSessionToken({ email: submittedEmail });
    if (!session) {
      return NextResponse.json({ error: 'Unable to initialize session.' }, { status: 500 });
    }

    clearRateLimitBucket(ipBucket);
    clearRateLimitBucket(ownerBucket);
    recordSuccessfulOwnerLogin();

    await recordSecurityEvent({
      eventType: 'OWNER_LOGIN_SUCCESS',
      actorEmail: submittedEmail,
      request,
      status: 'success',
      detail: 'Owner authenticated with verified email and bcrypt password',
    });

    const res = NextResponse.json(
      { ok: true, redirectTo: '/admin' },
      { headers: { 'Cache-Control': 'no-store, private' } }
    );
    attachOwnerSessionCookies(res, request, {
      token: session.token,
      csrfToken: session.csrfToken,
    });
    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid login request.' }, { status: 400 });
  }
}
