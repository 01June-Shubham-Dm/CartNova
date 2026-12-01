import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createServiceSupabaseClient } from '@/lib/supabase/server';
import { slugify } from '@/lib/utils';

export async function GET(request: Request) {
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const supabase = createServiceSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: 'Server database not configured.' }, { status: 503 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search')?.trim();
  const categoryId = searchParams.get('categoryId')?.trim();

  let query = supabase
    .from('products')
    .select('*, category:categories(*), images:product_images(*)')
    .order('created_at', { ascending: false });

  if (categoryId && categoryId !== 'all') {
    query = query.eq('category_id', categoryId);
  }
  if (search) {
    query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ products: data || [] });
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
    const name = String(body?.name || '').trim();
    const slug = slugify(String(body?.slug || name));
    const description = String(body?.description || '').trim();
    const category_id = body?.category_id || null;
    const price = Number(body?.price || 0);
    const discount_price =
      body?.discount_price !== null &&
      body?.discount_price !== '' &&
      body?.discount_price !== undefined
        ? Number(body.discount_price)
        : null;
    const stock = Math.max(0, Math.floor(Number(body?.stock || 0)));
    const is_featured = Boolean(body?.is_featured);
    const is_trending = Boolean(body?.is_trending);
    const is_bestseller = Boolean(body?.is_bestseller);
    const is_active = body?.is_active !== false;
    const imageUrls: string[] = Array.isArray(body?.image_urls)
      ? body.image_urls.map((u: string) => String(u).trim()).filter(Boolean)
      : [];

    if (!name || !slug || price <= 0) {
      return NextResponse.json(
        { error: 'Product name, valid slug, and positive price are required.' },
        { status: 400 }
      );
    }

    const { data: product, error } = await supabase
      .from('products')
      .insert({
        name,
        slug,
        description,
        category_id,
        price,
        discount_price,
        stock,
        is_featured,
        is_trending,
        is_bestseller,
        is_active,
      })
      .select()
      .single();

    if (error || !product) {
      return NextResponse.json({ error: error?.message || 'Could not create product.' }, { status: 400 });
    }

    if (imageUrls.length > 0) {
      await supabase.from('product_images').insert(
        imageUrls.map((url, idx) => ({
          product_id: product.id,
          url,
          sort_order: idx,
          is_primary: idx === 0,
        }))
      );
    }

    return NextResponse.json({ product }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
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
    if (!id) {
      return NextResponse.json({ error: 'Product ID is required.' }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) updates.name = String(body.name).trim();
    if (body.slug !== undefined) updates.slug = slugify(String(body.slug));
    if (body.description !== undefined) updates.description = String(body.description).trim();
    if (body.category_id !== undefined) updates.category_id = body.category_id || null;
    if (body.price !== undefined) updates.price = Number(body.price);
    if (body.discount_price !== undefined) {
      updates.discount_price =
        body.discount_price === null || body.discount_price === ''
          ? null
          : Number(body.discount_price);
    }
    if (body.stock !== undefined) updates.stock = Math.max(0, Math.floor(Number(body.stock)));
    if (body.is_featured !== undefined) updates.is_featured = Boolean(body.is_featured);
    if (body.is_trending !== undefined) updates.is_trending = Boolean(body.is_trending);
    if (body.is_bestseller !== undefined) updates.is_bestseller = Boolean(body.is_bestseller);
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

    const { data: product, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    if (Array.isArray(body.image_urls)) {
      const urls = body.image_urls.map((u: string) => String(u).trim()).filter(Boolean);
      await supabase.from('product_images').delete().eq('product_id', id);
      if (urls.length > 0) {
        await supabase.from('product_images').insert(
          urls.map((url: string, idx: number) => ({
            product_id: id,
            url,
            sort_order: idx,
            is_primary: idx === 0,
          }))
        );
      }
    }

    return NextResponse.json({ product });
  } catch {
    return NextResponse.json({ error: 'Invalid update payload.' }, { status: 400 });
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
  if (!id) {
    return NextResponse.json({ error: 'Product ID is required.' }, { status: 400 });
  }

  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) {
    return NextResponse.json(
      { error: 'Could not delete product (it may be referenced by existing orders). Deactivate it instead.' },
      { status: 400 }
    );
  }

  return NextResponse.json({ success: true });
}
