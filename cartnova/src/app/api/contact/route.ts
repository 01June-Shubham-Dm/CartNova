import { NextResponse } from 'next/server';
import { createPublicSupabaseClient, createServiceSupabaseClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body?.name || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const phone = String(body?.phone || '').trim();
    const message = String(body?.message || '').trim();

    if (name.length < 2) {
      return NextResponse.json({ error: 'Name must be at least 2 characters.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (phone && !/^[+\d\s()-]{7,20}$/.test(phone)) {
      return NextResponse.json({ error: 'Please enter a valid phone number.' }, { status: 400 });
    }
    if (message.length < 10) {
      return NextResponse.json(
        { error: 'Message must be at least 10 characters.' },
        { status: 400 }
      );
    }

    const supabase = createServiceSupabaseClient() ?? createPublicSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { error: 'Database is not configured. Add Supabase credentials in .env.local.' },
        { status: 503 }
      );
    }

    const { error } = await supabase.from('contact_messages').insert({
      name,
      email,
      phone,
      message,
    });

    if (error) {
      return NextResponse.json({ error: 'Failed to submit contact message.' }, { status: 500 });
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }
}
