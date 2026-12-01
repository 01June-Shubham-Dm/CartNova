import 'server-only';
import { createServerSupabaseClient, createServiceSupabaseClient } from './supabase/server';
import type { Profile } from './types';

export interface AuthSessionResult {
  user: {
    id: string;
    email?: string;
  } | null;
  profile: Profile | null;
}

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

  // Use service client if available to reliably inspect role, otherwise user-scoped client
  const reader = createServiceSupabaseClient() ?? supabase;
  const { data: profile } = await reader
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  return {
    user: { id: user.id, email: user.email },
    profile: (profile as Profile | null) ?? null,
  };
}

export async function requireAdmin(): Promise<
  | { authorized: true; user: { id: string; email?: string }; profile: Profile }
  | { authorized: false; status: number; error: string }
> {
  const { user, profile } = await getAuthSession();

  if (!user) {
    return { authorized: false, status: 401, error: 'Authentication required' };
  }

  if (!profile || profile.role !== 'admin') {
    return { authorized: false, status: 403, error: 'Administrator access required' };
  }

  return { authorized: true, user, profile };
}
