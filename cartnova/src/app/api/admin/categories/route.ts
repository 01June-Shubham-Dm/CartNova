import { adminJson, requireAdmin } from '@/lib/auth';
import { recordSecurityEvent } from '@/lib/admin-security';
import { getDemoStore, nextDemoId } from '@/lib/demo-store';
import { createServiceSupabaseClient } from '@/lib/supabase/server';
import { slugify } from '@/lib/utils';

function isSafeImageUrl(url: string): boolean {
  return !url || url.startsWith('https://') || url.startsWith('/');
}

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) {
    return adminJson({ error: auth.error }, auth.status);
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    const categories = [...getDemoStore().categories].sort((a, b) => a.sort_order - b.sort_order);
    return adminJson({ categories }, 200, request, auth.session);
  }

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) return adminJson({ error: 'Unable to load categories.' }, 500, request, auth.session);
  return adminJson({ categories: data || [] }, 200, request, auth.session);
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) {
    return adminJson({ error: auth.error }, auth.status);
  }

  const supabase = createServiceSupabaseClient();

  try {
    const body = await request.json();
    const name = String(body?.name || '').trim();
    const slug = slugify(String(body?.slug || name));
    const description = String(body?.description || '').trim();
    const image_url = String(body?.image_url || '').trim();
    const sort_order = Number(body?.sort_order || 0);

    if (!name || !slug || !isSafeImageUrl(image_url)) {
      return adminJson({ error: 'Category name, valid slug, and safe image URL are required.' }, 400, request, auth.session);
    }

    if (!supabase) {
      const store = getDemoStore();
      const cat = {
        id: nextDemoId('cat'),
        name,
        slug,
        description,
        image_url,
        sort_order,
        created_at: new Date().toISOString(),
      };
      store.categories.push(cat);
      await recordSecurityEvent({
        eventType: 'ADMIN_CATEGORY_CREATED',
        actorEmail: auth.user.email,
        request,
        status: 'success',
        detail: `Created demo category ${name} (${slug})`,
      });
      return adminJson({ category: cat }, 201, request, auth.session);
    }

    const { data, error } = await supabase
      .from('categories')
      .insert({ name, slug, description, image_url, sort_order })
      .select()
      .single();

    if (error) return adminJson({ error: 'Could not create category.' }, 400, request, auth.session);

    await recordSecurityEvent({
      eventType: 'ADMIN_CATEGORY_CREATED',
      actorEmail: auth.user.email,
      request,
      status: 'success',
      detail: `Created category ${name} (${slug})`,
    });

    return adminJson({ category: data }, 201, request, auth.session);
  } catch {
    return adminJson({ error: 'Invalid payload.' }, 400, request, auth.session);
  }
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
    if (!id) return adminJson({ error: 'Category ID required.' }, 400, request, auth.session);

    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) updates.name = String(body.name).trim();
    if (body.slug !== undefined) updates.slug = slugify(String(body.slug));
    if (body.description !== undefined) updates.description = String(body.description).trim();
    if (body.image_url !== undefined) {
      const url = String(body.image_url).trim();
      if (!isSafeImageUrl(url)) {
        return adminJson({ error: 'Invalid image URL protocol.' }, 400, request, auth.session);
      }
      updates.image_url = url;
    }
    if (body.sort_order !== undefined) updates.sort_order = Number(body.sort_order);

    if (!supabase) {
      const store = getDemoStore();
      const idx = store.categories.findIndex((c) => c.id === id);
      if (idx < 0) return adminJson({ error: 'Category not found.' }, 404, request, auth.session);
      const updated = { ...store.categories[idx], ...updates };
      store.categories[idx] = updated;
      await recordSecurityEvent({
        eventType: 'ADMIN_CATEGORY_UPDATED',
        actorEmail: auth.user.email,
        request,
        status: 'success',
        detail: `Updated demo category ${id}`,
      });
      return adminJson({ category: updated }, 200, request, auth.session);
    }

    const { data, error } = await supabase
      .from('categories')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) return adminJson({ error: 'Could not update category.' }, 400, request, auth.session);

    await recordSecurityEvent({
      eventType: 'ADMIN_CATEGORY_UPDATED',
      actorEmail: auth.user.email,
      request,
      status: 'success',
      detail: `Updated category ${id}`,
    });

    return adminJson({ category: data }, 200, request, auth.session);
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
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id')?.trim();
  if (!id) return adminJson({ error: 'Category ID required.' }, 400, request, auth.session);

  if (!supabase) {
    const store = getDemoStore();
    const idx = store.categories.findIndex((c) => c.id === id);
    if (idx < 0) return adminJson({ error: 'Category not found.' }, 404, request, auth.session);
    store.categories.splice(idx, 1);
    await recordSecurityEvent({
      eventType: 'ADMIN_CATEGORY_DELETED',
      actorEmail: auth.user.email,
      request,
      status: 'success',
      detail: `Deleted demo category ${id}`,
    });
    return adminJson({ success: true }, 200, request, auth.session);
  }

  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) return adminJson({ error: 'Could not delete category.' }, 400, request, auth.session);

  await recordSecurityEvent({
    eventType: 'ADMIN_CATEGORY_DELETED',
    actorEmail: auth.user.email,
    request,
    status: 'success',
    detail: `Deleted category ${id}`,
  });

  return adminJson({ success: true }, 200, request, auth.session);
}
