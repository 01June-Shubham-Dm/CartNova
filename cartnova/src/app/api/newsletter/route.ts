import { NextResponse } from 'next/server';
import { getDemoStore, nextDemoId } from '@/lib/demo-store';
import { createPublicSupabaseClient, createServiceSupabaseClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const email = String(body?.email || '').trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please provide a valid email address.' }, { status: 400 });
    }

    const supabase = createServiceSupabaseClient() ?? createPublicSupabaseClient();
    if (!supabase) {
      const store = getDemoStore();
      if (!store.subscribers.some((s) => s.email.toLowerCase() === email)) {
        store.subscribers.unshift({
          id: nextDemoId('sub'),
          email,
          created_at: new Date().toISOString(),
        });
      }
      return NextResponse.json({ success: true, email }, { status: 201 });
    }

    const { error } = await supabase
      .from('newsletter_subscribers')
      .upsert({ email }, { onConflict: 'email', ignoreDuplicates: true });

    if (error) {
      return NextResponse.json({ error: 'Failed to save subscription.' }, { status: 500 });
    }

    return NextResponse.json({ success: true, email }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }
}
