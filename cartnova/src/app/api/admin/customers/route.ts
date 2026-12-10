import { adminJson, requireAdmin } from '@/lib/auth';
import { getDemoStore } from '@/lib/demo-store';
import { createServiceSupabaseClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) {
    return adminJson({ error: auth.error }, auth.status);
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    const store = getDemoStore();
    const orderSummary = new Map<string, { count: number; spent: number }>();
    for (const order of store.orders) {
      const key = order.user_id || order.email;
      const prev = orderSummary.get(key) || { count: 0, spent: 0 };
      orderSummary.set(key, {
        count: prev.count + 1,
        spent: prev.spent + Number(order.total || 0),
      });
    }
    const customers = store.customers.map((c) => {
      const stats = orderSummary.get(c.id) || orderSummary.get(c.email) || { count: 0, spent: 0 };
      return {
        ...c,
        order_count: stats.count,
        total_spent: stats.spent,
      };
    });
    return adminJson({ customers, subscribers: store.subscribers }, 200, request, auth.session);
  }

  const [{ data: profiles }, { data: orders }, { data: subscribers }] = await Promise.all([
    supabase.from('profiles').select('id, email, full_name, phone, role, created_at').order('created_at', { ascending: false }),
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

  return adminJson(
    {
      customers,
      subscribers: subscribers || [],
    },
    200,
    request,
    auth.session
  );
}
