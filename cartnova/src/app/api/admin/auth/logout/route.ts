import { NextResponse } from 'next/server';
import {
  clearOwnerAuthCookies,
  getOwnerSecurityRecord,
  isSameOriginRequest,
  recordSecurityEvent,
  saveOwnerSecurityRecord,
  validateOwnerSessionFromRequest,
  verifyRequestCsrf,
} from '@/lib/admin-security';

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const sessionCheck = await validateOwnerSessionFromRequest(request);
  if (sessionCheck.valid) {
    if (!verifyRequestCsrf(request, sessionCheck.session.sid)) {
      return NextResponse.json({ error: 'CSRF validation failed.' }, { status: 403 });
    }

    const owner = await getOwnerSecurityRecord();
    if (owner) {
      await saveOwnerSecurityRecord({
        ...owner,
        tokenVersion: owner.tokenVersion + 1,
      });
    }

    await recordSecurityEvent({
      eventType: 'OWNER_LOGOUT',
      actorEmail: sessionCheck.owner.email,
      request,
      status: 'success',
      detail: 'Owner signed out and invalidated active session tokens',
    });
  }

  const res = NextResponse.json(
    { ok: true, redirectTo: '/admin/login?loggedOut=1' },
    { headers: { 'Cache-Control': 'no-store, private' } }
  );
  clearOwnerAuthCookies(res, request);
  return res;
}
