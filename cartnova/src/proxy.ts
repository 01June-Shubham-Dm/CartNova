import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import {
  OWNER_CSRF_COOKIE,
  OWNER_SESSION_COOKIE,
  getIdleTimeoutMs,
  isOwnerAuthConfigured,
  verifyOwnerSessionToken,
} from '@/lib/owner-token-crypto';
import { refreshSessionSlideCookies } from '@/lib/admin-security';

const PUBLIC_ADMIN_PATHS = new Set(['/admin/login']);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/api/admin/auth')) {
    const res = NextResponse.next({ request: { headers: request.headers } });
    res.headers.set('Cache-Control', 'no-store, private');
    return res;
  }

  if (PUBLIC_ADMIN_PATHS.has(pathname)) {
    const res = NextResponse.next({ request: { headers: request.headers } });
    res.headers.set('Cache-Control', 'no-store, private');
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return res;
  }

  if (pathname.startsWith('/api/admin')) {
    if (!isOwnerAuthConfigured().configured) {
      return NextResponse.json(
        { error: 'Admin authentication is not configured on the server.' },
        { status: 503 }
      );
    }
    const token = request.cookies.get(OWNER_SESSION_COOKIE)?.value;
    const verified = verifyOwnerSessionToken(token);
    if (!verified.valid) {
      const msg =
        verified.expiredReason === 'idle' || verified.expiredReason === 'expired'
          ? 'Session expired due to inactivity.'
          : 'Authentication required';
      return NextResponse.json({ error: msg }, { status: 401 });
    }
    const res = NextResponse.next({ request: { headers: request.headers } });
    res.headers.set('Cache-Control', 'no-store, private');
    return res;
  }

  if (pathname.startsWith('/admin')) {
    const loginUrl = new URL('/admin/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);

    if (!isOwnerAuthConfigured().configured) {
      return NextResponse.redirect(loginUrl);
    }

    const token = request.cookies.get(OWNER_SESSION_COOKIE)?.value;
    const verified = verifyOwnerSessionToken(token);
    if (!verified.valid) {
      if (verified.expiredReason === 'idle' || verified.expiredReason === 'expired') {
        loginUrl.searchParams.set('reason', 'expired');
      }
      const redirectRes = NextResponse.redirect(loginUrl);
      redirectRes.cookies.delete(OWNER_SESSION_COOKIE);
      redirectRes.cookies.delete(OWNER_CSRF_COOKIE);
      redirectRes.headers.set('Cache-Control', 'no-store, private');
      return redirectRes;
    }

    const res = NextResponse.next({ request: { headers: request.headers } });
    if (getIdleTimeoutMs() > 0) {
      refreshSessionSlideCookies(res, request, verified.payload);
    }
    res.headers.set('Cache-Control', 'no-store, private');
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return res;
  }

  // Non-admin public/customer storefront routes: preserve existing Supabase shopper session sync
  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  if (!isSupabaseConfigured()) {
    return response;
  }

  let updatedResponse = response;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          updatedResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            updatedResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  await supabase.auth.getUser();
  return updatedResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
