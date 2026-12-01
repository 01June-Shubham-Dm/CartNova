import { createPublicSupabaseClient } from './supabase/server';
import { isSupabaseConfigured } from './supabase/client';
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
  const configured = isSupabaseConfigured();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return { categories: [], configured };

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error || !data) return { categories: [], configured };
  return { categories: data as Category[], configured };
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return null;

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
  const configured = isSupabaseConfigured();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return { products: [], configured };

  let categoryId: string | undefined;
  if (options.categorySlug && options.categorySlug !== 'all') {
    const { data: cat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', options.categorySlug)
      .maybeSingle();
    if (!cat) return { products: [], configured };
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
  if (error || !data) return { products: [], configured };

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

  return { products, configured };
}

export async function getProductBySlug(slug: string): Promise<{
  product: Product | null;
  reviews: Review[];
  related: Product[];
}> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return { product: null, reviews: [], related: [] };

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
  if (!supabase) return [];

  const { data } = await supabase.from('blog_categories').select('*').order('name');
  return (data as BlogCategory[]) || [];
}

export async function getBlogPosts(options: {
  categorySlug?: string;
  search?: string;
  limit?: number;
} = {}): Promise<{ posts: BlogPost[]; configured: boolean }> {
  const configured = isSupabaseConfigured();
  const supabase = createPublicSupabaseClient();
  if (!supabase) return { posts: [], configured };

  let categoryId: string | undefined;
  if (options.categorySlug && options.categorySlug !== 'all') {
    const { data: cat } = await supabase
      .from('blog_categories')
      .select('id')
      .eq('slug', options.categorySlug)
      .maybeSingle();
    if (!cat) return { posts: [], configured };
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
  return { posts: (data as BlogPost[]) || [], configured };
}

export async function getBlogPostBySlug(slug: string): Promise<{
  post: BlogPost | null;
  related: BlogPost[];
}> {
  const supabase = createPublicSupabaseClient();
  if (!supabase) return { post: null, related: [] };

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
