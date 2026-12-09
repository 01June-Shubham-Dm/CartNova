import { NextResponse } from 'next/server';
import {
  checkIpRateLimit,
  consumeBackupRecoveryCode,
  decryptStoredTotpSecret,
  generateBackupRecoveryCodes,
  generatePasswordResetToken,
  getClientIp,
  getOwnerSecurityRecord,
  hashPassword,
  isAccountLocked,
  isSameOriginRequest,
  recordFailedOwnerAttempt,
  recordIpAttempt,
  recordSecurityEvent,
  saveOwnerSecurityRecord,
  validatePasswordStrength,
  verifyPasswordResetToken,
  verifyTotpCode,
} from '@/lib/admin-security';
import { isAuthorizedOwnerEmail } from '@/lib/owner-token-crypto';

async function sendOwnerRecoveryEmail(toEmail: string, resetUrl: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail = process.env.RESEND_FROM_EMAIL?.trim();
  if (!apiKey || !fromEmail) return false;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: 'CartNova Owner Admin Password Recovery',
        html: `<p>A password recovery request was initiated for CartNova Owner Admin.</p>
<p><a href="${resetUrl}">Reset Owner Password (valid for 15 minutes)</a></p>
<p>You will still be required to enter your live 6-digit 2FA Authenticator code to finalize recovery.</p>`,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const ip = getClientIp(request);
  const bucket = `recover:${ip}`;
  const rate = checkIpRateLimit(bucket);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Too many recovery attempts. Wait ${rate.retryAfterSec} seconds.` },
      { status: 429, headers: { 'Retry-After': String(rate.retryAfterSec) } }
    );
  }

  try {
    const body = await request.json();
    const mode = String(body?.mode || 'reset-with-2fa').trim();
    const submittedEmail = String(body?.email || '').trim().toLowerCase();

    if (!isAuthorizedOwnerEmail(submittedEmail)) {
      recordIpAttempt(bucket);
      await recordSecurityEvent({
        eventType: 'RECOVERY_BLOCKED_UNAUTHORIZED_EMAIL',
        actorEmail: submittedEmail,
        request,
        status: 'blocked',
        detail: 'Rejected password recovery request for unauthorized email address',
      });
      return NextResponse.json(
        { error: 'Password recovery is restricted exclusively to the authorized owner email.' },
        { status: 403 }
      );
    }

    const owner = await getOwnerSecurityRecord();
    if (!owner) {
      return NextResponse.json(
        { error: 'Owner account setup must be completed first.' },
        { status: 409 }
      );
    }

    const lock = isAccountLocked(owner);
    if (lock.locked) {
      return NextResponse.json(
        { error: 'Owner account is temporarily locked due to repeated failed attempts.' },
        { status: 423, headers: { 'Retry-After': String(lock.retryAfterSec) } }
      );
    }

    const totpSecret = decryptStoredTotpSecret(owner);
    if (!totpSecret) {
      return NextResponse.json({ error: 'Server 2FA configuration unavailable.' }, { status: 500 });
    }

    if (mode === 'request-email-reset') {
      const emailReady = Boolean(
        process.env.RESEND_API_KEY?.trim() && process.env.RESEND_FROM_EMAIL?.trim()
      );
      if (!emailReady) {
        return NextResponse.json(
          {
            error:
              'Email delivery (RESEND_API_KEY / RESEND_FROM_EMAIL) is not configured on this server. Use your Authenticator 2FA + Backup Recovery Code option below.',
          },
          { status: 503 }
        );
      }

      const { rawToken, tokenHash, expiresAt } = generatePasswordResetToken();
      await saveOwnerSecurityRecord({
        ...owner,
        resetTokenHash: tokenHash,
        resetTokenExpiresAt: expiresAt,
      });

      const origin = new URL(request.url).origin;
      const resetUrl = `${origin}/admin/recover?token=${encodeURIComponent(rawToken)}`;
      const sent = await sendOwnerRecoveryEmail(owner.email, resetUrl);

      await recordSecurityEvent({
        eventType: sent ? 'RECOVERY_EMAIL_SENT' : 'RECOVERY_EMAIL_FAILED',
        actorEmail: owner.email,
        request,
        status: sent ? 'success' : 'failure',
        detail: sent ? 'Sent single-use 15m recovery link to owner email' : 'Email provider rejected send',
      });

      if (!sent) {
        return NextResponse.json({ error: 'Unable to send recovery email right now.' }, { status: 502 });
      }
      return NextResponse.json({
        ok: true,
        message: 'Recovery link sent to the authorized owner email address (expires in 15 minutes).',
      });
    }

    const totpCode = String(body?.totpCode || '').trim();
    const newPassword = String(body?.newPassword || '');
    const pwError = validatePasswordStrength(newPassword);
    if (pwError) {
      return NextResponse.json({ error: pwError }, { status: 400 });
    }

    const totp = verifyTotpCode(totpSecret, totpCode, owner.lastTotpStep);
    if (!totp.valid || totp.step === null) {
      recordIpAttempt(bucket);
      await recordFailedOwnerAttempt(owner);
      await recordSecurityEvent({
        eventType: 'RECOVERY_MFA_FAILED',
        actorEmail: owner.email,
        request,
        status: 'failure',
        detail: 'Invalid TOTP 2FA code during owner password recovery',
      });
      return NextResponse.json({ error: 'Invalid 6-digit authenticator code.' }, { status: 401 });
    }

    let remainingHashes = owner.recoveryCodeHashes;

    if (mode === 'complete-email-reset') {
      const resetToken = String(body?.token || '').trim();
      const validToken = verifyPasswordResetToken(
        resetToken,
        owner.resetTokenHash,
        owner.resetTokenExpiresAt
      );
      if (!validToken) {
        recordIpAttempt(bucket);
        await recordFailedOwnerAttempt(owner);
        await recordSecurityEvent({
          eventType: 'RECOVERY_TOKEN_INVALID',
          actorEmail: owner.email,
          request,
          status: 'failure',
          detail: 'Expired or invalid email recovery token',
        });
        return NextResponse.json({ error: 'Invalid or expired recovery token.' }, { status: 401 });
      }
    } else if (mode === 'reset-with-2fa') {
      const backupCode = String(body?.recoveryCode || '').trim();
      const backupCheck = await consumeBackupRecoveryCode(owner.recoveryCodeHashes, backupCode);
      if (!backupCheck.matched) {
        recordIpAttempt(bucket);
        await recordFailedOwnerAttempt(owner);
        await recordSecurityEvent({
          eventType: 'RECOVERY_BACKUP_CODE_FAILED',
          actorEmail: owner.email,
          request,
          status: 'failure',
          detail: 'Invalid backup recovery code during password recovery',
        });
        return NextResponse.json(
          { error: 'Invalid backup recovery code.' },
          { status: 401 }
        );
      }
      remainingHashes = backupCheck.remainingHashes;
    } else {
      return NextResponse.json({ error: 'Unsupported recovery mode.' }, { status: 400 });
    }

    const regenerateBackupCodes = Boolean(body?.regenerateBackupCodes);
    let freshPlainCodes: string[] | undefined;
    if (regenerateBackupCodes) {
      const fresh = await generateBackupRecoveryCodes();
      freshPlainCodes = fresh.plainCodes;
      remainingHashes = fresh.hashes;
    }

    const newPasswordHash = await hashPassword(newPassword);
    await saveOwnerSecurityRecord({
      ...owner,
      passwordHash: newPasswordHash,
      recoveryCodeHashes: remainingHashes,
      lastTotpStep: totp.step,
      tokenVersion: owner.tokenVersion + 1,
      failedAttempts: 0,
      lockedUntil: null,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    });

    await recordSecurityEvent({
      eventType: 'OWNER_PASSWORD_RECOVERED',
      actorEmail: owner.email,
      request,
      status: 'success',
      detail: 'Owner password rotated cleanly and all prior sessions revoked',
    });

    return NextResponse.json(
      {
        ok: true,
        message: 'Password updated securely. All prior sessions have been signed out.',
        recoveryCodes: freshPlainCodes,
      },
      { headers: { 'Cache-Control': 'no-store, private' } }
    );
  } catch {
    return NextResponse.json({ error: 'Invalid recovery request.' }, { status: 400 });
  }
}
