import type { MetadataRoute } from 'next';
import { getBlogPosts, getCategories, getProducts } from '@/lib/data';
import { SITE_URL } from '@/lib/utils';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticDate = '2026-12-09T00:00:00.000Z';

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: staticDate, changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/shop`, lastModified: staticDate, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/blog`, lastModified: staticDate, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/about`, lastModified: staticDate, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/contact`, lastModified: staticDate, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${SITE_URL}/policies`, lastModified: staticDate, changeFrequency: 'monthly', priority: 0.6 },
  ];

  const [{ categories }, { products }, { posts }] = await Promise.all([
    getCategories(),
    getProducts(),
    getBlogPosts(),
  ]);

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${SITE_URL}/categories/${cat.slug}`,
    lastModified: cat.created_at || staticDate,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  const productRoutes: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${SITE_URL}/shop/${product.slug}`,
    lastModified: product.created_at || staticDate,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const blogRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    lastModified: post.published_at || post.created_at || staticDate,
    changeFrequency: 'monthly',
    priority: 0.7,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes, ...blogRoutes];
}
