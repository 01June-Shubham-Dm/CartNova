import 'server-only';
import { NextResponse } from 'next/server';
import { createServerSupabaseClient, createServiceSupabaseClient } from './supabase/server';
import {
  recordSecurityEvent,
  refreshSessionSlideCookies,
  validateOwnerSessionFromRequest,
  verifyRequestCsrf,
} from './admin-security';
import { isAuthorizedOwnerEmail, type OwnerSessionPayload } from './owner-token-crypto';
import type { Profile } from './types';

export interface AuthSessionResult {
  user: {
    id: string;
    email?: string;
  } | null;
  profile: Profile | null;
}

/**
 * Customer storefront authentication session reader.
 * Strictly strips admin privileges from any account other than the verified owner email.
 */
export async function getAuthSession(): Promise<AuthSessionResult> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { user: null, profile: null };

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { user: null, profile: null };
  }

  const reader = createServiceSupabaseClient() ?? supabase;
  const { data: profileData } = await reader
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  const profile = (profileData as Profile | null) ?? null;
  if (profile && profile.role === 'admin' && !isAuthorizedOwnerEmail(user.email)) {
    profile.role = 'customer';
  }

  return {
    user: { id: user.id, email: user.email },
    profile,
  };
}

export async function requireAdmin(request?: Request): Promise<
  | {
      authorized: true;
      user: { id: string; email: string };
      profile: Profile;
      session: OwnerSessionPayload;
    }
  | { authorized: false; status: number; error: string }
> {
  const result = await validateOwnerSessionFromRequest(request);
  if (!result.valid) {
    if (request) {
      await recordSecurityEvent({
        eventType: 'UNAUTHORIZED_ADMIN_API_ACCESS',
        request,
        status: 'blocked',
        detail: `${new URL(request.url).pathname}: ${result.reason}`,
      });
    }
    return { authorized: false, status: result.status, error: result.reason };
  }

  if (request) {
    const method = request.method.toUpperCase();
    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      if (!verifyRequestCsrf(request, result.session.sid)) {
        await recordSecurityEvent({
          eventType: 'CSRF_BLOCKED',
          actorEmail: result.ownerEmail,
          request,
          status: 'blocked',
          detail: `Blocked ${method} ${new URL(request.url).pathname} without valid CSRF/Origin`,
        });
        return { authorized: false, status: 403, error: 'CSRF validation failed.' };
      }
    }
  }

  const profile: Profile = {
    id: 'owner',
    email: result.ownerEmail,
    full_name: 'CartNova Owner',
    role: 'admin',
    created_at: new Date(result.session.iat).toISOString(),
  };

  return {
    authorized: true,
    user: { id: 'owner', email: result.ownerEmail },
    profile,
    session: result.session,
  };
}

export function adminJson<T>(
  body: T,
  status = 200,
  request?: Request,
  session?: OwnerSessionPayload
): NextResponse {
  const res = NextResponse.json(body, { status });
  if (request && session) {
    refreshSessionSlideCookies(res, request, session);
  }
  res.headers.set('Cache-Control', 'no-store, private');
  return res;
}
