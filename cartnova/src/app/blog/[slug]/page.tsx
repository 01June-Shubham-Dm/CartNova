import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Calendar, User, ChevronRight, ArrowLeft } from 'lucide-react';
import { getBlogPostBySlug } from '@/lib/data';
import { formatDate, PLACEHOLDER_BLOG, SITE_NAME, SITE_URL } from '@/lib/utils';
import SafeImage from '@/components/ui/SafeImage';
import SocialShare from '@/components/ui/SocialShare';
import JsonLd from '@/components/seo/JsonLd';

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { post } = await getBlogPostBySlug(slug);

  if (!post) {
    return {
      title: 'Blog Article',
      alternates: { canonical: `/blog/${slug}` },
    };
  }

  return {
    title: post.title,
    description: post.excerpt,
    alternates: {
      canonical: `/blog/${post.slug}`,
    },
    openGraph: {
      type: 'article',
      title: `${post.title} | ${SITE_NAME}`,
      description: post.excerpt,
      images: post.featured_image ? [{ url: post.featured_image, alt: post.title }] : undefined,
      publishedTime: post.published_at || post.created_at,
      authors: [post.author_name],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${post.title} | ${SITE_NAME}`,
      description: post.excerpt,
      images: post.featured_image ? [post.featured_image] : undefined,
    },
  };
}

async function BlogPostContent({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const { post, related } = await getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const postUrl = `${SITE_URL}/blog/${post.slug}`;

  const blogJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    image: post.featured_image || PLACEHOLDER_BLOG,
    datePublished: post.published_at || post.created_at,
    author: {
      '@type': 'Person',
      name: post.author_name,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: SITE_URL,
    },
    mainEntityOfPage: postUrl,
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
      { '@type': 'ListItem', position: 3, name: post.title, item: postUrl },
    ],
  };

  return (
    <>
      <JsonLd data={blogJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      <article className="mx-auto max-w-4xl">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mb-6">
          <Link href="/" className="hover:text-gray-900">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/blog" className="hover:text-gray-900">
            Blog
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-gray-900 line-clamp-1">{post.title}</span>
        </nav>

        <header>
          {post.category && (
            <Link
              href={`/blog?category=${post.category.slug}`}
              className="inline-flex rounded-full bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700"
            >
              {post.category.name}
            </Link>
          )}
          <h1 className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-gray-900 leading-tight">
            {post.title}
          </h1>
          <p className="mt-4 text-base sm:text-lg text-gray-600 leading-relaxed">
            {post.excerpt}
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-gray-200 py-4 text-sm text-gray-600">
            <div className="flex items-center gap-5">
              <span className="inline-flex items-center gap-1.5 font-medium text-gray-900">
                <User className="h-4 w-4 text-gray-400" />
                {post.author_name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-gray-400" />
                {formatDate(post.published_at || post.created_at)}
              </span>
            </div>
            <SocialShare url={postUrl} title={post.title} />
          </div>
        </header>

        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-3xl border border-gray-200 bg-gray-100 my-8">
          <SafeImage
            src={post.featured_image || PLACEHOLDER_BLOG}
            alt={post.title}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 896px"
            className="object-cover"
          />
        </div>

        {/* Article Body */}
        <div
          className="article-prose max-w-none"
          dangerouslySetInnerHTML={{ __html: post.content }}
        />

        <div className="mt-10 rounded-2xl border border-gray-200 bg-gray-50 p-6">
          <h2 className="text-base font-bold text-gray-900">Explore Related Store Collections</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              { label: "Men's Fashion", href: '/categories/mens-fashion' },
              { label: "Women's Fashion", href: '/categories/womens-fashion' },
              { label: 'Electronics', href: '/categories/electronics' },
              { label: 'Beauty & Personal Care', href: '/categories/beauty-personal-care' },
              { label: 'Home & Living', href: '/categories/home-living' },
              { label: 'Shop All Products', href: '/shop' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full border border-gray-200 bg-white px-4 py-1.5 text-xs font-medium text-gray-800 hover:border-gray-900 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-gray-200 flex items-center justify-between">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-900 hover:text-sky-600"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Journal</span>
          </Link>
          <SocialShare url={postUrl} title={post.title} />
        </div>
      </article>

      {/* Related Articles */}
      {related.length > 0 && (
        <section className="mx-auto max-w-6xl mt-16 pt-12 border-t border-gray-200">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Related Articles</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((item) => (
              <Link
                key={item.id}
                href={`/blog/${item.slug}`}
                className="group rounded-2xl border border-gray-200 bg-white overflow-hidden hover:shadow-lg transition-all"
              >
                <div className="relative aspect-[16/9] bg-gray-100">
                  <SafeImage
                    src={item.featured_image || PLACEHOLDER_BLOG}
                    alt={item.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-4">
                  <p className="text-xs text-gray-500">
                    {formatDate(item.published_at || item.created_at)}
                  </p>
                  <h3 className="mt-1 text-base font-bold text-gray-900 group-hover:text-sky-600 line-clamp-2">
                    {item.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default function BlogPostPage({ params }: BlogPostPageProps) {
  return (
    <div className="px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <Suspense
        fallback={
          <div className="mx-auto max-w-4xl space-y-6">
            <div className="h-12 w-3/4 rounded skeleton" />
            <div className="aspect-[16/9] rounded-3xl skeleton" />
            <div className="h-40 rounded skeleton" />
          </div>
        }
      >
        <BlogPostContent params={params} />
      </Suspense>
    </div>
  );
}
