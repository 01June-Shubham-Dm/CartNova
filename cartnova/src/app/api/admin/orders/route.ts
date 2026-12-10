import { adminJson, requireAdmin } from '@/lib/auth';
import { recordSecurityEvent } from '@/lib/admin-security';
import { getDemoStore } from '@/lib/demo-store';
import { createServiceSupabaseClient } from '@/lib/supabase/server';

const VALID_ORDER_STATUSES = new Set([
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
]);
const VALID_PAYMENT_STATUSES = new Set(['pending', 'paid', 'failed']);

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) {
    return adminJson({ error: auth.error }, auth.status);
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    const orders = [...getDemoStore().orders].sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    );
    return adminJson({ orders }, 200, request, auth.session);
  }

  const { data, error } = await supabase
    .from('orders')
    .select('*, items:order_items(*)')
    .order('created_at', { ascending: false });

  if (error) return adminJson({ error: 'Unable to load orders.' }, 500, request, auth.session);
  return adminJson({ orders: data || [] }, 200, request, auth.session);
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) {
    return adminJson({ error: auth.error }, auth.status);
  }

  const supabase = createServiceSupabaseClient();

  try {
    const body = await request.json();
    const id = String(body?.id || '').trim();
    if (!id) return adminJson({ error: 'Order ID required.' }, 400, request, auth.session);

    const updates: Record<string, string> = {};
    if (body.status !== undefined) {
      const s = String(body.status);
      if (!VALID_ORDER_STATUSES.has(s)) {
        return adminJson({ error: 'Invalid order status.' }, 400, request, auth.session);
      }
      updates.status = s;
    }
    if (body.payment_status !== undefined) {
      const ps = String(body.payment_status);
      if (!VALID_PAYMENT_STATUSES.has(ps)) {
        return adminJson({ error: 'Invalid payment status.' }, 400, request, auth.session);
      }
      updates.payment_status = ps;
    }

    if (!supabase) {
      const store = getDemoStore();
      const idx = store.orders.findIndex((o) => o.id === id);
      if (idx < 0) return adminJson({ error: 'Order not found.' }, 404, request, auth.session);
      const updated = { ...store.orders[idx], ...updates } as (typeof store.orders)[number];
      store.orders[idx] = updated;
      await recordSecurityEvent({
        eventType: 'ADMIN_ORDER_UPDATED',
        actorEmail: auth.user.email,
        request,
        status: 'success',
        detail: `Updated demo order ${id}`,
      });
      return adminJson({ order: updated }, 200, request, auth.session);
    }

    const { data, error } = await supabase
      .from('orders')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) return adminJson({ error: 'Could not update order.' }, 400, request, auth.session);

    await recordSecurityEvent({
      eventType: 'ADMIN_ORDER_UPDATED',
      actorEmail: auth.user.email,
      request,
      status: 'success',
      detail: `Updated order ${id}`,
    });

    return adminJson({ order: data }, 200, request, auth.session);
  } catch {
    return adminJson({ error: 'Invalid payload.' }, 400, request, auth.session);
  }
}
