import { adminJson, requireAdmin } from '@/lib/auth';
import { recordSecurityEvent } from '@/lib/admin-security';
import { getDemoStore, nextDemoId } from '@/lib/demo-store';
import { createServiceSupabaseClient } from '@/lib/supabase/server';
import { slugify } from '@/lib/utils';

function sanitizeSearchTerm(raw: string): string {
  return raw.replace(/[(),.%*\\'";]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

function isSafeImageUrl(url: string): boolean {
  return url.startsWith('https://') || url.startsWith('/');
}

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.authorized) {
    return adminJson({ error: auth.error }, auth.status);
  }

  const supabase = createServiceSupabaseClient();
  const { searchParams } = new URL(request.url);
  const rawSearch = searchParams.get('search')?.trim() || '';
  const search = sanitizeSearchTerm(rawSearch);
  const categoryId = searchParams.get('categoryId')?.trim();

  if (!supabase) {
    const store = getDemoStore();
    const catById = new Map(store.categories.map((c) => [c.id, c]));
    let list = store.products.map((p) => ({
      ...p,
      category: p.category_id ? (catById.get(p.category_id) ?? null) : null,
    }));
    if (categoryId && categoryId !== 'all') {
      list = list.filter((p) => p.category_id === categoryId);
    }
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(
        (p) => p.name.toLowerCase().includes(s) || p.description.toLowerCase().includes(s)
      );
    }
    list.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return adminJson({ products: list }, 200, request, auth.session);
  }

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
    return adminJson({ error: 'Unable to load products.' }, 500, request, auth.session);
  }

  return adminJson({ products: data || [] }, 200, request, auth.session);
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
      ? body.image_urls.map((u: string) => String(u).trim()).filter(isSafeImageUrl)
      : [];

    if (!name || !slug || !Number.isFinite(price) || price <= 0) {
      return adminJson(
        { error: 'Product name, valid slug, and positive price are required.' },
        400,
        request,
        auth.session
      );
    }

    if (!supabase) {
      const store = getDemoStore();
      const id = nextDemoId('prod');
      const product = {
        id,
        category_id,
        name,
        slug,
        description,
        price,
        discount_price,
        stock,
        is_featured,
        is_trending,
        is_bestseller,
        is_active,
        created_at: new Date().toISOString(),
        category: category_id ? (store.categories.find((c) => c.id === category_id) ?? null) : null,
        images: imageUrls.map((url, idx) => ({
          id: `${id}-img-${idx + 1}`,
          product_id: id,
          url,
          sort_order: idx,
          is_primary: idx === 0,
        })),
      };
      store.products.unshift(product);
      await recordSecurityEvent({
        eventType: 'ADMIN_PRODUCT_CREATED',
        actorEmail: auth.user.email,
        request,
        status: 'success',
        detail: `Created demo product ${name} (${slug})`,
      });
      return adminJson({ product }, 201, request, auth.session);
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
      return adminJson({ error: 'Could not create product.' }, 400, request, auth.session);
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

    await recordSecurityEvent({
      eventType: 'ADMIN_PRODUCT_CREATED',
      actorEmail: auth.user.email,
      request,
      status: 'success',
      detail: `Created product ${name} (${slug})`,
    });

    return adminJson({ product }, 201, request, auth.session);
  } catch {
    return adminJson({ error: 'Invalid request body.' }, 400, request, auth.session);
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
    if (!id) {
      return adminJson({ error: 'Product ID is required.' }, 400, request, auth.session);
    }

    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) updates.name = String(body.name).trim();
    if (body.slug !== undefined) updates.slug = slugify(String(body.slug));
    if (body.description !== undefined) updates.description = String(body.description).trim();
    if (body.category_id !== undefined) updates.category_id = body.category_id || null;
    if (body.price !== undefined) {
      const p = Number(body.price);
      if (!Number.isFinite(p) || p <= 0) {
        return adminJson({ error: 'Price must be positive.' }, 400, request, auth.session);
      }
      updates.price = p;
    }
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

    if (!supabase) {
      const store = getDemoStore();
      const idx = store.products.findIndex((p) => p.id === id);
      if (idx < 0) {
        return adminJson({ error: 'Product not found.' }, 404, request, auth.session);
      }
      const existing = store.products[idx];
      const nextCatId =
        updates.category_id !== undefined ? (updates.category_id as string | null) : existing.category_id;
      const updated = {
        ...existing,
        ...updates,
        category_id: nextCatId,
        category: nextCatId ? (store.categories.find((c) => c.id === nextCatId) ?? null) : null,
        images: Array.isArray(body.image_urls)
          ? body.image_urls
              .map((u: string) => String(u).trim())
              .filter(isSafeImageUrl)
              .map((url: string, imgIdx: number) => ({
                id: `${id}-img-${imgIdx + 1}`,
                product_id: id,
                url,
                sort_order: imgIdx,
                is_primary: imgIdx === 0,
              }))
          : existing.images,
      };
      store.products[idx] = updated;
      await recordSecurityEvent({
        eventType: 'ADMIN_PRODUCT_UPDATED',
        actorEmail: auth.user.email,
        request,
        status: 'success',
        detail: `Updated demo product ${id}`,
      });
      return adminJson({ product: updated }, 200, request, auth.session);
    }

    const { data: product, error } = await supabase
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return adminJson({ error: 'Could not update product.' }, 400, request, auth.session);
    }

    if (Array.isArray(body.image_urls)) {
      const urls = body.image_urls.map((u: string) => String(u).trim()).filter(isSafeImageUrl);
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

    await recordSecurityEvent({
      eventType: 'ADMIN_PRODUCT_UPDATED',
      actorEmail: auth.user.email,
      request,
      status: 'success',
      detail: `Updated product ${id}`,
    });

    return adminJson({ product }, 200, request, auth.session);
  } catch {
    return adminJson({ error: 'Invalid update payload.' }, 400, request, auth.session);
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
  if (!id) {
    return adminJson({ error: 'Product ID is required.' }, 400, request, auth.session);
  }

  if (!supabase) {
    const store = getDemoStore();
    const idx = store.products.findIndex((p) => p.id === id);
    if (idx < 0) return adminJson({ error: 'Product not found.' }, 404, request, auth.session);
    store.products.splice(idx, 1);
    await recordSecurityEvent({
      eventType: 'ADMIN_PRODUCT_DELETED',
      actorEmail: auth.user.email,
      request,
      status: 'success',
      detail: `Deleted demo product ${id}`,
    });
    return adminJson({ success: true }, 200, request, auth.session);
  }

  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) {
    return adminJson(
      { error: 'Could not delete product (it may be referenced by existing orders). Deactivate it instead.' },
      400,
      request,
      auth.session
    );
  }

  await recordSecurityEvent({
    eventType: 'ADMIN_PRODUCT_DELETED',
    actorEmail: auth.user.email,
    request,
    status: 'success',
    detail: `Deleted product ${id}`,
  });

  return adminJson({ success: true }, 200, request, auth.session);
}
