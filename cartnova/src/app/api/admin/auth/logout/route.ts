import { NextResponse } from 'next/server';
import {
  clearOwnerAuthCookies,
  isSameOriginRequest,
  recordSecurityEvent,
  validateOwnerSessionFromRequest,
  verifyRequestCsrf,
} from '@/lib/admin-security';
import { revokeSessionId } from '@/lib/owner-token-crypto';

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const sessionCheck = await validateOwnerSessionFromRequest(request);
  if (sessionCheck.valid) {
    if (!verifyRequestCsrf(request, sessionCheck.session.sid)) {
      return NextResponse.json({ error: 'CSRF validation failed.' }, { status: 403 });
    }

    revokeSessionId(sessionCheck.session.sid, sessionCheck.session.exp);

    await recordSecurityEvent({
      eventType: 'OWNER_LOGOUT',
      actorEmail: sessionCheck.ownerEmail,
      request,
      status: 'success',
      detail: 'Owner signed out and revoked active session',
    });
  }

  const res = NextResponse.json(
    { ok: true, redirectTo: '/admin/login?loggedOut=1' },
    { headers: { 'Cache-Control': 'no-store, private' } }
  );
  clearOwnerAuthCookies(res, request);
  return res;
}
