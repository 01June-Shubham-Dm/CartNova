import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createServiceSupabaseClient } from '@/lib/supabase/server';
import { slugify } from '@/lib/utils';

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Server database not configured.' }, { status: 503 });
  }

  const [{ data: posts }, { data: categories }] = await Promise.all([
    supabase
      .from('blog_posts')
      .select('*, category:blog_categories(*)')
      .order('created_at', { ascending: false }),
    supabase.from('blog_categories').select('*').order('name'),
  ]);

  return NextResponse.json({ posts: posts || [], categories: categories || [] });
}

export async function POST(request: Request) {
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
    const title = String(body?.title || '').trim();
    const slug = slugify(String(body?.slug || title));
    const excerpt = String(body?.excerpt || '').trim();
    const content = String(body?.content || '').trim();
    const featured_image = String(body?.featured_image || '').trim();
    const author_name = String(body?.author_name || 'CartNova Editorial').trim();
    const category_id = body?.category_id || null;
    const is_published = Boolean(body?.is_published);

    if (!title || !slug) {
      return NextResponse.json({ error: 'Post title and slug are required.' }, { status: 400 });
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
        author_id: auth.user.id,
        category_id,
        is_published,
        published_at: is_published ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ post: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
  }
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
    if (!id) return NextResponse.json({ error: 'Post ID required.' }, { status: 400 });

    const updates: Record<string, unknown> = {};
    if (body.title !== undefined) updates.title = String(body.title).trim();
    if (body.slug !== undefined) updates.slug = slugify(String(body.slug));
    if (body.excerpt !== undefined) updates.excerpt = String(body.excerpt).trim();
    if (body.content !== undefined) updates.content = String(body.content).trim();
    if (body.featured_image !== undefined) updates.featured_image = String(body.featured_image).trim();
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

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ post: data });
  } catch {
    return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Server database not configured.' }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Post ID required.' }, { status: 400 });

  const { error } = await supabase.from('blog_posts').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ success: true });
}
