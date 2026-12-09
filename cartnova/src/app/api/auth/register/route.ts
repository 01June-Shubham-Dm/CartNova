import { NextResponse } from 'next/server';
import { createServiceSupabaseClient } from '@/lib/supabase/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { recordSecurityEvent } from '@/lib/admin-security';
import { isAuthorizedOwnerEmail } from '@/lib/owner-token-crypto';

/**
 * Server-protected customer registration route.
 * Explicitly blocks claiming the authorized owner email address or admin role
 * via public signup, preserving shopper registration exclusively as `customer`.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const fullName = String(body?.fullName || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const password = String(body?.password || '');

    if (fullName.length < 2) {
      return NextResponse.json({ error: 'Please enter your full name.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    if (isAuthorizedOwnerEmail(email)) {
      await recordSecurityEvent({
        eventType: 'PUBLIC_OWNER_SIGNUP_BLOCKED',
        actorEmail: email,
        request,
        status: 'blocked',
        detail: 'Blocked attempt to register authorized owner email via public signup',
      });
      return NextResponse.json(
        { error: 'Public registration for this email address is disabled.' },
        { status: 403 }
      );
    }

    const supabase = createServiceSupabaseClient() ?? (await createServerSupabaseClient());
    if (!supabase) {
      return NextResponse.json(
        { error: 'Customer authentication database is not configured on this server.' },
        { status: 503 }
      );
    }

    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (signUpError) {
      return NextResponse.json({ error: 'Could not register account. Please verify your details.' }, { status: 400 });
    }

    return NextResponse.json(
      { ok: true, message: 'Customer account created! Please check your email if verification is enabled.' },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Invalid registration payload.' }, { status: 400 });
  }
}
