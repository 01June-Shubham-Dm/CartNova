import { adminJson, requireAdmin } from '@/lib/auth';
import { recordSecurityEvent } from '@/lib/admin-security';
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
    return adminJson({ error: 'Server database not configured.' }, 503, request, auth.session);
  }

  const [{ data: posts }, { data: categories }] = await Promise.all([
    supabase
      .from('blog_posts')
      .select('*, category:blog_categories(*)')
      .order('created_at', { ascending: false }),
    supabase.from('blog_categories').select('*').order('name'),
  ]);

  return adminJson({ posts: posts || [], categories: categories || [] }, 200, request, auth.session);
}

export async function POST(request: Request) {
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
    const title = String(body?.title || '').trim();
    const slug = slugify(String(body?.slug || title));
    const excerpt = String(body?.excerpt || '').trim();
    const content = String(body?.content || '').trim();
    const featured_image = String(body?.featured_image || '').trim();
    const author_name = String(body?.author_name || 'CartNova Editorial').trim();
    const category_id = body?.category_id || null;
    const is_published = Boolean(body?.is_published);

    if (!title || !slug || !isSafeImageUrl(featured_image)) {
      return adminJson(
        { error: 'Post title, valid slug, and safe image URL are required.' },
        400,
        request,
        auth.session
      );
    }

    const { data, error } = await supabase
      .from('blog_posts')
      .insert({
        title,
        slug,
        excerpt,
        content,
        featured_image,
        author_name,
        author_id: null,
        category_id,
        is_published,
        published_at: is_published ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (error) return adminJson({ error: 'Could not create blog post.' }, 400, request, auth.session);

    await recordSecurityEvent({
      eventType: 'ADMIN_BLOG_CREATED',
      actorEmail: auth.user.email,
      request,
      status: 'success',
      detail: `Created blog post ${slug}`,
    });

    return adminJson({ post: data }, 201, request, auth.session);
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
  if (!supabase) {
    return adminJson({ error: 'Server database not configured.' }, 503, request, auth.session);
  }

  try {
    const body = await request.json();
    const id = String(body?.id || '').trim();
    if (!id) return adminJson({ error: 'Post ID required.' }, 400, request, auth.session);

    const updates: Record<string, unknown> = {};
    if (body.title !== undefined) updates.title = String(body.title).trim();
    if (body.slug !== undefined) updates.slug = slugify(String(body.slug));
    if (body.excerpt !== undefined) updates.excerpt = String(body.excerpt).trim();
    if (body.content !== undefined) updates.content = String(body.content).trim();
    if (body.featured_image !== undefined) {
      const img = String(body.featured_image).trim();
      if (!isSafeImageUrl(img)) {
        return adminJson({ error: 'Invalid image URL protocol.' }, 400, request, auth.session);
      }
      updates.featured_image = img;
    }
    if (body.author_name !== undefined) updates.author_name = String(body.author_name).trim();
    if (body.category_id !== undefined) updates.category_id = body.category_id || null;
    if (body.is_published !== undefined) {
      updates.is_published = Boolean(body.is_published);
      if (body.is_published) updates.published_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from('blog_posts')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) return adminJson({ error: 'Could not update blog post.' }, 400, request, auth.session);

    await recordSecurityEvent({
      eventType: 'ADMIN_BLOG_UPDATED',
      actorEmail: auth.user.email,
      request,
      status: 'success',
      detail: `Updated blog post ${id}`,
    });

    return adminJson({ post: data }, 200, request, auth.session);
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
  if (!id) return adminJson({ error: 'Post ID required.' }, 400, request, auth.session);

  const { error } = await supabase.from('blog_posts').delete().eq('id', id);
  if (error) return adminJson({ error: 'Could not delete blog post.' }, 400, request, auth.session);

  await recordSecurityEvent({
    eventType: 'ADMIN_BLOG_DELETED',
    actorEmail: auth.user.email,
    request,
    status: 'success',
    detail: `Deleted blog post ${id}`,
  });

  return adminJson({ success: true }, 200, request, auth.session);
}
