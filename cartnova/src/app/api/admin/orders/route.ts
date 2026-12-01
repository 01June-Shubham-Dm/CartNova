import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createServiceSupabaseClient } from '@/lib/supabase/server';

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Server database not configured.' }, { status: 503 });
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ orders: data || [] });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Server database not configured.' }, { status: 503 });
  }

  try {
    const body = await request.json();
    const id = String(body?.id || '');
    if (!id) return NextResponse.json({ error: 'Order ID required.' }, { status: 400 });

    const updates: Record<string, string> = {};
    if (body.status) updates.status = String(body.status);
    if (body.payment_status) updates.payment_status = String(body.payment_status);

    const { data, error } = await supabase
      .from('orders')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ order: data });
  } catch {
    return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
  }
}
