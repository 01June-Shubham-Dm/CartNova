import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, User, ArrowRight } from 'lucide-react';
import { getBlogCategories, getBlogPosts } from '@/lib/data';
import JsonLd from '@/components/seo/JsonLd';
import { buildOpenGraph, buildTwitterCard, formatDate, PLACEHOLDER_BLOG, SITE_URL } from '@/lib/utils';
import SafeImage from '@/components/ui/SafeImage';

const BLOG_TITLE = 'Lifestyle, Tech and Fashion Buying Guides';
const BLOG_DESC =
  'Read CartNova editorial guides covering wardrobe styling, consumer tech reviews, clean beauty routines, and modern interior living inspiration.';

export const metadata: Metadata = {
  title: BLOG_TITLE,
  description: BLOG_DESC,
  alternates: {
    canonical: '/blog',
  },
  openGraph: buildOpenGraph(`${BLOG_TITLE} | CartNova`, BLOG_DESC, '/blog'),
  twitter: buildTwitterCard(`${BLOG_TITLE} | CartNova`, BLOG_DESC),
};

const blogJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Blog',
  name: `${BLOG_TITLE} | CartNova`,
  description: BLOG_DESC,
  url: `${SITE_URL}/blog`,
};

const blogBreadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
  ],
};

interface BlogPageProps {
  searchParams: Promise<{ category?: string; search?: string }>;
}

async function BlogContent({ searchParams }: BlogPageProps) {
  const { category, search } = await searchParams;
  const activeCat = category || 'all';

  const [categories, { posts, configured }] = await Promise.all([
    getBlogCategories(),
    getBlogPosts({ categorySlug: activeCat, search }),
  ]);

  return (
    <div className="space-y-8">
      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/blog"
          className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
            activeCat === 'all'
              ? 'bg-gray-900 text-white'
              : 'border border-gray-200 bg-white text-gray-700 hover:border-gray-900'
          }`}
        >
          All Stories
        </Link>
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/blog?category=${cat.slug}`}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              activeCat === cat.slug
                ? 'bg-gray-900 text-white'
                : 'border border-gray-200 bg-white text-gray-700 hover:border-gray-900'
            }`}
          >
            {cat.name}
          </Link>
        ))}
      </div>

      {!configured ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center text-sm text-amber-900">
          Connect Supabase and run <code className="font-mono">supabase/seed.sql</code> to load
          CartNova Journal articles.
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 py-16 text-center">
          <p className="text-sm text-gray-500">No published articles found in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {posts.map((post) => (
            <article
              key={post.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition-all hover:shadow-xl hover:-translate-y-1"
            >
              <Link
                href={`/blog/${post.slug}`}
                className="relative aspect-[16/9] w-full overflow-hidden bg-gray-100"
              >
                <SafeImage
                  src={post.featured_image || PLACEHOLDER_BLOG}
                  alt={post.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </Link>

              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center gap-3 text-xs text-gray-500">
                  {post.category && (
                    <span className="rounded-full bg-sky-50 px-2.5 py-0.5 font-semibold text-sky-700">
                      {post.category.name}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(post.published_at || post.created_at)}
                  </span>
                </div>

                <Link href={`/blog/${post.slug}`} className="mt-3">
                  <h2 className="text-xl font-bold text-gray-900 group-hover:text-sky-600 transition-colors leading-snug">
                    {post.title}
                  </h2>
                </Link>

                <p className="mt-2.5 text-sm text-gray-600 line-clamp-3 flex-1">{post.excerpt}</p>

                <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                    <User className="h-3.5 w-3.5 text-gray-400" />
                    {post.author_name}
                  </span>
                  <Link
                    href={`/blog/${post.slug}`}
                    className="inline-flex items-center gap-1 font-semibold text-gray-900 group-hover:text-sky-600"
                  >
                    Read More <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function BlogPage({ searchParams }: BlogPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <JsonLd data={blogJsonLd} />
      <JsonLd data={blogBreadcrumbJsonLd} />
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
          CartNova Journal
        </p>
        <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
          Style, Living &amp; Tech Stories
        </h1>
        <p className="mt-2 text-sm sm:text-base text-gray-600">
          Practical styling guides, buying advice, and everyday inspiration curated by our editors.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-2xl skeleton" />
            ))}
          </div>
        }
      >
        <BlogContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
