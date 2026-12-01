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

  const [{ data: profiles }, { data: orders }, { data: subscribers }] = await Promise.all([
    supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    supabase.from('orders').select('user_id, email, total'),
    supabase.from('newsletter_subscribers').select('*').order('created_at', { ascending: false }),
  ]);

  const orderSummary = new Map<string, { count: number; spent: number }>();
  for (const order of orders || []) {
    const key = order.user_id || order.email;
    const prev = orderSummary.get(key) || { count: 0, spent: 0 };
    orderSummary.set(key, {
      count: prev.count + 1,
      spent: prev.spent + Number(order.total || 0),
    });
  }

  const customers = (profiles || []).map((p) => {
    const stats = orderSummary.get(p.id) || orderSummary.get(p.email) || { count: 0, spent: 0 };
    return {
      ...p,
      order_count: stats.count,
      total_spent: stats.spent,
    };
  });

  return NextResponse.json({
    customers,
    subscribers: subscribers || [],
  });
}
