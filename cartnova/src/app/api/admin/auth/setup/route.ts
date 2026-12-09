import { NextResponse } from 'next/server';
import {
  attachOwnerSessionCookies,
  buildOtpAuthUri,
  checkIpRateLimit,
  clearIpAttempts,
  encryptTotpSecret,
  generateBackupRecoveryCodes,
  generateBase32Secret,
  getClientIp,
  getOwnerSecurityRecord,
  hashPassword,
  isSameOriginRequest,
  recordIpAttempt,
  recordSecurityEvent,
  saveOwnerSecurityRecord,
  validatePasswordStrength,
  verifyTotpCode,
} from '@/lib/admin-security';
import {
  OWNER_SETUP_COOKIE,
  createOwnerSessionToken,
  createSetupDraftToken,
  getAuthorizedOwnerEmail,
  getSessionSecret,
  isAuthorizedOwnerEmail,
  isHttpsOrigin,
  timingSafeEqualStr,
  verifySetupDraftToken,
} from '@/lib/owner-token-crypto';
import { extractCookieFromHeader } from '@/lib/admin-security';

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  if (!getSessionSecret()) {
    return NextResponse.json(
      { error: 'ADMIN_SESSION_SECRET (32+ chars) must be configured in server environment.' },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const bucket = `setup:${ip}`;
  const rate = checkIpRateLimit(bucket);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many setup attempts. Retry in ${rate.retryAfterSec} seconds.` },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  // Initial setup can ONLY run once across the entire system lifecycle
  const existingOwner = await getOwnerSecurityRecord();
  if (existingOwner) {
    await recordSecurityEvent({
      eventType: 'SETUP_REUSE_BLOCKED',
      request,
      status: 'blocked',
      detail: 'Blocked attempt to reuse /api/admin/auth/setup after owner setup completion',
    });
    return NextResponse.json(
      { error: 'Initial owner setup has already been completed and is permanently locked.' },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const action = String(body?.action || '').trim();
    const submittedEmail = String(body?.email || '').trim().toLowerCase();
    const setupToken = String(body?.setupToken || '').trim();

    const envSetupToken = process.env.ADMIN_SETUP_TOKEN?.trim();
    if (envSetupToken) {
      if (!setupToken || !timingSafeEqualStr(setupToken, envSetupToken)) {
        recordIpAttempt(bucket);
        await recordSecurityEvent({
          eventType: 'SETUP_TOKEN_FAILED',
          actorEmail: submittedEmail,
          request,
          status: 'failure',
          detail: 'Invalid setup token during initial owner setup',
        });
        return NextResponse.json({ error: 'Invalid setup verification token.' }, { status: 403 });
      }
    }

    if (!isAuthorizedOwnerEmail(submittedEmail)) {
      recordIpAttempt(bucket);
      await recordSecurityEvent({
        eventType: 'UNAUTHORIZED_SETUP_EMAIL',
        actorEmail: submittedEmail,
        request,
        status: 'blocked',
        detail: 'Rejected non-owner email during initial setup',
      });
      return NextResponse.json(
        { error: 'Setup is restricted exclusively to the authorized owner email address.' },
        { status: 403 }
      );
    }

    const ownerEmail = getAuthorizedOwnerEmail();

    if (action === 'init') {
      const totpSecret = generateBase32Secret();
      const otpAuthUri = buildOtpAuthUri(ownerEmail, totpSecret);
      const draftToken = createSetupDraftToken(ownerEmail, totpSecret);
      if (!draftToken) {
        return NextResponse.json({ error: 'Unable to initialize 2FA setup draft.' }, { status: 500 });
      }

      const res = NextResponse.json(
        { ok: true, totpSecret, otpAuthUri },
        { headers: { 'Cache-Control': 'no-store, private' } }
      );
      res.cookies.set(OWNER_SETUP_COOKIE, draftToken, {
        httpOnly: true,
        sameSite: 'strict',
        secure: isHttpsOrigin(request),
        path: '/',
        maxAge: 600,
      });
      return res;
    }

    if (action === 'complete') {
      const password = String(body?.password || '');
      const totpCode = String(body?.totpCode || '');
      const draftCookie = extractCookieFromHeader(request, OWNER_SETUP_COOKIE);
      const draft = verifySetupDraftToken(draftCookie);

      if (!draft || draft.email !== ownerEmail) {
        recordIpAttempt(bucket);
        return NextResponse.json(
          { error: 'Setup session expired. Please generate a fresh 2FA key.' },
          { status: 400 }
        );
      }

      const pwError = validatePasswordStrength(password);
      if (pwError) {
        return NextResponse.json({ error: pwError }, { status: 400 });
      }

      const mfaCheck = verifyTotpCode(draft.totpSecret, totpCode, null);
      if (!mfaCheck.valid || mfaCheck.step === null) {
        recordIpAttempt(bucket);
        return NextResponse.json(
          { error: 'Invalid 6-digit authenticator code. Verify your device clock and try again.' },
          { status: 400 }
        );
      }

      // Re-verify uniqueness immediately before writing
      if (await getOwnerSecurityRecord()) {
        return NextResponse.json(
          { error: 'Initial owner setup has already been completed and is locked.' },
          { status: 403 }
        );
      }

      const encryptedTotp = encryptTotpSecret(draft.totpSecret);
      if (!encryptedTotp) {
        return NextResponse.json({ error: 'Encryption error during setup.' }, { status: 500 });
      }

      const passwordHash = await hashPassword(password);
      const { plainCodes, hashes } = await generateBackupRecoveryCodes();
      const nowIso = new Date().toISOString();

      const saved = await saveOwnerSecurityRecord({
        email: ownerEmail,
        passwordHash,
        totpSecretEnc: encryptedTotp,
        recoveryCodeHashes: hashes,
        tokenVersion: 1,
        failedAttempts: 0,
        lockedUntil: null,
        lastTotpStep: mfaCheck.step,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
        setupCompletedAt: nowIso,
        lastLoginAt: nowIso,
        updatedAt: nowIso,
      });

      if (!saved) {
        return NextResponse.json(
          { error: 'Failed to persist owner credentials on server.' },
          { status: 500 }
        );
      }

      clearIpAttempts(bucket);
      await recordSecurityEvent({
        eventType: 'OWNER_SETUP_COMPLETED',
        actorEmail: ownerEmail,
        request,
        status: 'success',
        detail: 'Initial owner account configured with bcrypt + TOTP 2FA + backup codes',
      });

      const session = createOwnerSessionToken({ email: ownerEmail, tokenVersion: 1 });
      if (!session) {
        return NextResponse.json({ error: 'Could not issue owner session.' }, { status: 500 });
      }

      const res = NextResponse.json(
        {
          ok: true,
          recoveryCodes: plainCodes,
          redirectTo: '/admin',
        },
        { status: 201, headers: { 'Cache-Control': 'no-store, private' } }
      );
      attachOwnerSessionCookies(res, request, session.payload, session.token, session.csrfToken);
      return res;
    }

    return NextResponse.json({ error: 'Unsupported setup action.' }, { status: 400 });
  } catch {
    return NextResponse.json({ error: 'Invalid setup request.' }, { status: 400 });
  }
}
