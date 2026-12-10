import { createPublicSupabaseClient } from './supabase/server';
import { getDemoStore } from './demo-store';
import type { BlogCategory, BlogPost, Category, Product, Review } from './types';

export interface ProductQueryOptions {
  categorySlug?: string;
  search?: string;
  sort?: 'newest' | 'price-asc' | 'price-desc' | 'discount' | 'featured';
  minPrice?: number;
  maxPrice?: number;
  featuredOnly?: boolean;
  trendingOnly?: boolean;
  bestsellerOnly?: boolean;
  dealsOnly?: boolean;
  limit?: number;
}

export async function getCategories(): Promise<{ categories: Category[]; configured: boolean }> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    const categories = [...getDemoStore().categories].sort((a, b) => a.sort_order - b.sort_order);
    return { categories, configured: true };
  }

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error || !data) return { categories: [], configured: true };
  return { categories: data as Category[], configured: true };
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return getDemoStore().categories.find((c) => c.slug === slug) ?? null;
  }

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (error || !data) return null;
  return data as Category;
}

export async function getProducts(options: ProductQueryOptions = {}): Promise<{
  products: Product[];
  configured: boolean;
}> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    const store = getDemoStore();
    const catById = new Map(store.categories.map((c) => [c.id, c]));
    let list = store.products.filter((p) => p.is_active);

    if (options.categorySlug && options.categorySlug !== 'all') {
      const cat = store.categories.find((c) => c.slug === options.categorySlug);
      if (!cat) return { products: [], configured: true };
      list = list.filter((p) => p.category_id === cat.id);
    }
    if (options.featuredOnly) list = list.filter((p) => p.is_featured);
    if (options.trendingOnly) list = list.filter((p) => p.is_trending);
    if (options.bestsellerOnly) list = list.filter((p) => p.is_bestseller);
    if (options.dealsOnly) {
      list = list.filter((p) => p.discount_price !== null && p.discount_price < p.price);
    }
    if (options.search?.trim()) {
      const term = options.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term)
      );
    }

    list = list.map((p) => ({
      ...p,
      category: p.category_id ? (catById.get(p.category_id) ?? null) : null,
      images: [...(p.images || [])].sort((a, b) => a.sort_order - b.sort_order),
    }));

    switch (options.sort) {
      case 'price-asc':
        list.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        list.sort((a, b) => b.price - a.price);
        break;
      case 'featured':
        list.sort(
          (a, b) =>
            Number(b.is_featured) - Number(a.is_featured) ||
            b.created_at.localeCompare(a.created_at)
        );
        break;
      case 'discount':
        list.sort((a, b) => {
          const discA =
            a.discount_price && a.discount_price < a.price ? (a.price - a.discount_price) / a.price : 0;
          const discB =
            b.discount_price && b.discount_price < b.price ? (b.price - b.discount_price) / b.price : 0;
          return discB - discA;
        });
        break;
      case 'newest':
      default:
        list.sort((a, b) => b.created_at.localeCompare(a.created_at));
        break;
    }

    if (options.minPrice !== undefined) {
      list = list.filter(
        (p) =>
          (p.discount_price && p.discount_price < p.price ? p.discount_price : p.price) >=
          options.minPrice!
      );
    }
    if (options.maxPrice !== undefined) {
      list = list.filter(
        (p) =>
          (p.discount_price && p.discount_price < p.price ? p.discount_price : p.price) <=
          options.maxPrice!
      );
    }
    if (options.limit) {
      list = list.slice(0, options.limit);
    }

    return { products: list, configured: true };
  }

  let categoryId: string | undefined;
  if (options.categorySlug && options.categorySlug !== 'all') {
    const { data: cat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', options.categorySlug)
      .maybeSingle();
    if (!cat) return { products: [], configured: true };
    categoryId = cat.id;
  }

  let query = supabase
    .from('products')
    .select(
      `
      *,
      category:categories(*),
      images:product_images(*)
    `
    )
    .eq('is_active', true);

  if (categoryId) query = query.eq('category_id', categoryId);
  if (options.featuredOnly) query = query.eq('is_featured', true);
  if (options.trendingOnly) query = query.eq('is_trending', true);
  if (options.bestsellerOnly) query = query.eq('is_bestseller', true);
  if (options.dealsOnly) query = query.not('discount_price', 'is', null);

  if (options.search && options.search.trim()) {
    const term = options.search.trim();
    query = query.or(`name.ilike.%${term}%,description.ilike.%${term}%`);
  }

  switch (options.sort) {
    case 'price-asc':
      query = query.order('price', { ascending: true });
      break;
    case 'price-desc':
      query = query.order('price', { ascending: false });
      break;
    case 'featured':
      query = query.order('is_featured', { ascending: false }).order('created_at', { ascending: false });
      break;
    case 'newest':
    default:
      query = query.order('created_at', { ascending: false });
      break;
  }

  if (options.limit) {
    query = query.limit(options.limit);
  }

  const { data, error } = await query;
  if (error || !data) return { products: [], configured: true };

  let products = (data as Product[]).map((product) => ({
    ...product,
    images: (product.images || []).sort((a, b) => a.sort_order - b.sort_order),
  }));

  if (options.minPrice !== undefined) {
    products = products.filter(
      (p) => (p.discount_price && p.discount_price < p.price ? p.discount_price : p.price) >= options.minPrice!
    );
  }

  if (options.maxPrice !== undefined) {
    products = products.filter(
      (p) => (p.discount_price && p.discount_price < p.price ? p.discount_price : p.price) <= options.maxPrice!
    );
  }

  if (options.sort === 'discount') {
    products.sort((a, b) => {
      const discA = a.discount_price && a.discount_price < a.price ? (a.price - a.discount_price) / a.price : 0;
      const discB = b.discount_price && b.discount_price < b.price ? (b.price - b.discount_price) / b.price : 0;
      return discB - discA;
    });
  }

  return { products, configured: true };
}

export async function getProductBySlug(slug: string): Promise<{
  product: Product | null;
  reviews: Review[];
  related: Product[];
}> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    const store = getDemoStore();
    const catById = new Map(store.categories.map((c) => [c.id, c]));
    const found = store.products.find((p) => p.slug === slug && p.is_active);
    if (!found) return { product: null, reviews: [], related: [] };

    const product: Product = {
      ...found,
      category: found.category_id ? (catById.get(found.category_id) ?? null) : null,
      images: [...(found.images || [])].sort((a, b) => a.sort_order - b.sort_order),
    };
    const reviews = store.reviews
      .filter((r) => r.product_id === product.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    const related = store.products
      .filter((p) => p.is_active && p.category_id === product.category_id && p.id !== product.id)
      .slice(0, 4)
      .map((item) => ({
        ...item,
        category: item.category_id ? (catById.get(item.category_id) ?? null) : null,
        images: [...(item.images || [])].sort((a, b) => a.sort_order - b.sort_order),
      }));
    return { product, reviews, related };
  }

  const { data: productData, error } = await supabase
    .from('products')
    .select(
      `
      *,
      category:categories(*),
      images:product_images(*)
    `
    )
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (error || !productData) {
    return { product: null, reviews: [], related: [] };
  }

  const product: Product = {
    ...(productData as Product),
    images: ((productData as Product).images || []).sort((a, b) => a.sort_order - b.sort_order),
  };

  const [{ data: reviewsData }, { data: relatedData }] = await Promise.all([
    supabase
      .from('reviews')
      .select('*')
      .eq('product_id', product.id)
      .order('created_at', { ascending: false }),
    product.category_id
      ? supabase
          .from('products')
          .select('*, category:categories(*), images:product_images(*)')
          .eq('category_id', product.category_id)
          .eq('is_active', true)
          .neq('id', product.id)
          .limit(4)
      : Promise.resolve({ data: [] }),
  ]);

  const related = ((relatedData as Product[]) || []).map((item) => ({
    ...item,
    images: (item.images || []).sort((a, b) => a.sort_order - b.sort_order),
  }));

  return {
    product,
    reviews: (reviewsData as Review[]) || [],
    related,
  };
}

export async function getBlogCategories(): Promise<BlogCategory[]> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return [...getDemoStore().blogCategories].sort((a, b) => a.name.localeCompare(b.name));
  }

  const { data } = await supabase.from('blog_categories').select('*').order('name');
  return (data as BlogCategory[]) || [];
}

export async function getBlogPosts(options: {
  categorySlug?: string;
  search?: string;
  limit?: number;
} = {}): Promise<{ posts: BlogPost[]; configured: boolean }> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    const store = getDemoStore();
    const catById = new Map(store.blogCategories.map((c) => [c.id, c]));
    let list = store.blogPosts.filter((p) => p.is_published);

    if (options.categorySlug && options.categorySlug !== 'all') {
      const cat = store.blogCategories.find((c) => c.slug === options.categorySlug);
      if (!cat) return { posts: [], configured: true };
      list = list.filter((p) => p.category_id === cat.id);
    }
    if (options.search?.trim()) {
      const term = options.search.trim().toLowerCase();
      list = list.filter(
        (p) => p.title.toLowerCase().includes(term) || p.excerpt.toLowerCase().includes(term)
      );
    }
    list = list
      .map((p) => ({
        ...p,
        category: p.category_id ? (catById.get(p.category_id) ?? null) : null,
      }))
      .sort((a, b) => (b.published_at || b.created_at).localeCompare(a.published_at || a.created_at));

    if (options.limit) list = list.slice(0, options.limit);
    return { posts: list, configured: true };
  }

  let categoryId: string | undefined;
  if (options.categorySlug && options.categorySlug !== 'all') {
    const { data: cat } = await supabase
      .from('blog_categories')
      .select('id')
      .eq('slug', options.categorySlug)
      .maybeSingle();
    if (!cat) return { posts: [], configured: true };
    categoryId = cat.id;
  }

  let query = supabase
    .from('blog_posts')
    .select('*, category:blog_categories(*)')
    .eq('is_published', true)
    .order('published_at', { ascending: false });

  if (categoryId) query = query.eq('category_id', categoryId);
  if (options.search && options.search.trim()) {
    const term = options.search.trim();
    query = query.or(`title.ilike.%${term}%,excerpt.ilike.%${term}%`);
  }
  if (options.limit) query = query.limit(options.limit);

  const { data } = await query;
  return { posts: (data as BlogPost[]) || [], configured: true };
}

export async function getBlogPostBySlug(slug: string): Promise<{
  post: BlogPost | null;
  related: BlogPost[];
}> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    const store = getDemoStore();
    const catById = new Map(store.blogCategories.map((c) => [c.id, c]));
    const found = store.blogPosts.find((p) => p.slug === slug && p.is_published);
    if (!found) return { post: null, related: [] };
    const post: BlogPost = {
      ...found,
      category: found.category_id ? (catById.get(found.category_id) ?? null) : null,
    };
    const related = store.blogPosts
      .filter((p) => p.is_published && p.id !== post.id)
      .slice(0, 3)
      .map((p) => ({
        ...p,
        category: p.category_id ? (catById.get(p.category_id) ?? null) : null,
      }));
    return { post, related };
  }

  const { data: postData } = await supabase
    .from('blog_posts')
    .select('*, category:blog_categories(*)')
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle();

  if (!postData) return { post: null, related: [] };

  const post = postData as BlogPost;

  const { data: relatedData } = await supabase
    .from('blog_posts')
    .select('*, category:blog_categories(*)')
    .eq('is_published', true)
    .neq('id', post.id)
    .order('published_at', { ascending: false })
    .limit(3);

  return {
    post,
    related: (relatedData as BlogPost[]) || [],
  };
}
