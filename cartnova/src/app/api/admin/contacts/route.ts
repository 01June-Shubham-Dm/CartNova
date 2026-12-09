import { adminJson, requireAdmin } from '@/lib/auth';
import { recordSecurityEvent } from '@/lib/admin-security';
import { createServiceSupabaseClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) {
    return adminJson({ error: auth.error }, auth.status);
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return adminJson({ error: 'Server database not configured.' }, 503, request, auth.session);
  }

  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return adminJson({ error: 'Unable to load contact messages.' }, 500, request, auth.session);
  return adminJson({ messages: data || [] }, 200, request, auth.session);
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) {
    return adminJson({ error: auth.error }, auth.status);
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return adminJson({ error: 'Server database not configured.' }, 503, request, auth.session);
  }

  try {
    const body = await request.json();
    const id = String(body?.id || '').trim();
    if (!id) return adminJson({ error: 'Message ID required.' }, 400, request, auth.session);

    const { data, error } = await supabase
      .from('contact_messages')
      .update({ is_read: Boolean(body?.is_read) })
      .eq('id', id)
      .select()
      .single();

    if (error) return adminJson({ error: 'Could not update message.' }, 400, request, auth.session);

    await recordSecurityEvent({
      eventType: 'ADMIN_CONTACT_UPDATED',
      actorEmail: auth.user.email,
      request,
      status: 'success',
      detail: `Marked contact message ${id} as ${Boolean(body?.is_read) ? 'read' : 'unread'}`,
    });

    return adminJson({ message: data }, 200, request, auth.session);
  } catch {
    return adminJson({ error: 'Invalid payload.' }, 400, request, auth.session);
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) {
    return adminJson({ error: auth.error }, auth.status);
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return adminJson({ error: 'Server database not configured.' }, 503, request, auth.session);
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id')?.trim();
  if (!id) return adminJson({ error: 'Message ID required.' }, 400, request, auth.session);

  const { error } = await supabase.from('contact_messages').delete().eq('id', id);
  if (error) return adminJson({ error: 'Could not delete message.' }, 400, request, auth.session);

  await recordSecurityEvent({
    eventType: 'ADMIN_CONTACT_DELETED',
    actorEmail: auth.user.email,
    request,
    status: 'success',
    detail: `Deleted contact message ${id}`,
  });

  return adminJson({ success: true }, 200, request, auth.session);
}
