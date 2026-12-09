import { NextResponse, connection } from 'next/server';
import {
  getOwnerSecurityRecord,
  validateOwnerSessionFromRequest,
} from '@/lib/admin-security';
import { getIdleTimeoutMs, getSessionSecret } from '@/lib/owner-token-crypto';

export async function GET(request: Request) {
  await connection();
  const secretConfigured = Boolean(getSessionSecret());
  const owner = await getOwnerSecurityRecord();
  const setupRequired = !owner;
  const requiresSetupToken = Boolean(process.env.ADMIN_SETUP_TOKEN?.trim());

  const sessionCheck = await validateOwnerSessionFromRequest(request);
  if (sessionCheck.valid) {
    return NextResponse.json(
      {
        secretConfigured,
        setupRequired: false,
        requiresSetupToken: false,
        authenticated: true,
        ownerEmail: sessionCheck.owner.email,
        idleTimeoutMinutes: Math.floor(getIdleTimeoutMs() / 60000),
      },
      { headers: { 'Cache-Control': 'no-store, private' } }
    );
  }

  return NextResponse.json(
    {
      secretConfigured,
      setupRequired,
      requiresSetupToken: setupRequired && requiresSetupToken,
      authenticated: false,
      idleTimeoutMinutes: Math.floor(getIdleTimeoutMs() / 60000),
    },
    { headers: { 'Cache-Control': 'no-store, private' } }
  );
}
