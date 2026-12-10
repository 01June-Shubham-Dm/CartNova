import { NextResponse, connection } from 'next/server';
import { validateOwnerSessionFromRequest } from '@/lib/admin-security';
import { getIdleTimeoutMs, isOwnerAuthConfigured } from '@/lib/owner-token-crypto';

export async function GET(request: Request) {
  await connection();
  const config = isOwnerAuthConfigured();
  const sessionCheck = await validateOwnerSessionFromRequest(request);

  if (sessionCheck.valid) {
    return NextResponse.json(
      {
        configured: config.configured,
        authenticated: true,
        ownerEmail: sessionCheck.ownerEmail,
        idleTimeoutMinutes: Math.floor(getIdleTimeoutMs() / 60000),
      },
      { headers: { 'Cache-Control': 'no-store, private' } }
    );
  }

  return NextResponse.json(
    {
      configured: config.configured,
      authenticated: false,
      idleTimeoutMinutes: Math.floor(getIdleTimeoutMs() / 60000),
    },
    { headers: { 'Cache-Control': 'no-store, private' } }
  );
}
