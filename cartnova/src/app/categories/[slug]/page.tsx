import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { getCategoryBySlug, getProducts, getCategories } from '@/lib/data';
import { SITE_URL, PLACEHOLDER_CATEGORY } from '@/lib/utils';
import ProductCard from '@/components/product/ProductCard';
import SafeImage from '@/components/ui/SafeImage';
import JsonLd from '@/components/seo/JsonLd';

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ sort?: 'newest' | 'price-asc' | 'price-desc' | 'discount' }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return {
      title: 'Category',
      alternates: { canonical: `/categories/${slug}` },
    };
  }

  return {
    title: category.name,
    description: category.description || `Shop ${category.name} at CartNova.`,
    alternates: {
      canonical: `/categories/${category.slug}`,
    },
    openGraph: {
      title: `${category.name} | CartNova`,
      description: category.description,
      images: category.image_url ? [{ url: category.image_url }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${category.name} | CartNova`,
      description: category.description || `Shop ${category.name} at CartNova.`,
      images: category.image_url ? [category.image_url] : undefined,
    },
  };
}

async function CategoryContent({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  const { sort } = await searchParams;

  const [category, { products }, { categories }] = await Promise.all([
    getCategoryBySlug(slug),
    getProducts({ categorySlug: slug, sort: sort || 'newest' }),
    getCategories(),
  ]);

  if (!category && categories.length > 0) {
    notFound();
  }

  const displayName = category?.name || slug.replace(/-/g, ' ');

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE_URL}/shop` },
      {
        '@type': 'ListItem',
        position: 3,
        name: displayName,
        item: `${SITE_URL}/categories/${slug}`,
      },
    ],
  };

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `${displayName} — CartNova`,
    description: category?.description || `Shop curated ${displayName} at CartNova.`,
    url: `${SITE_URL}/categories/${slug}`,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: products.length,
      itemListElement: products.map((item, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
        url: `${SITE_URL}/shop/${item.slug}`,
      })),
    },
  };

  return (
    <>
      <JsonLd data={breadcrumbJsonLd} />
      <JsonLd data={collectionJsonLd} />

      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-500 mb-6">
        <Link href="/" className="hover:text-gray-900">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/shop" className="hover:text-gray-900">
          Shop
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-gray-900 capitalize">{displayName}</span>
      </nav>

      {/* Category Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-gray-200 bg-[#021331] text-white p-8 sm:p-12 mb-10">
        {category?.image_url && (
          <SafeImage
            src={category.image_url || PLACEHOLDER_CATEGORY}
            alt={displayName}
            fill
            sizes="100vw"
            className="object-cover opacity-35"
          />
        )}
        <div className="relative z-10 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Category Collection
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold capitalize">{displayName}</h1>
          {category?.description && (
            <p className="mt-3 text-sm sm:text-base text-gray-200">{category.description}</p>
          )}
        </div>
      </div>

      {/* Quick Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <p className="text-sm text-gray-600">
          <span className="font-semibold text-gray-900">{products.length}</span> products available
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: 'Newest', value: 'newest' },
            { label: 'Price: Low-High', value: 'price-asc' },
            { label: 'Price: High-Low', value: 'price-desc' },
            { label: 'Best Deals', value: 'discount' },
          ].map((option) => (
            <Link
              key={option.value}
              href={`/categories/${slug}?sort=${option.value}`}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                (sort || 'newest') === option.value
                  ? 'bg-gray-900 text-white'
                  : 'border border-gray-200 bg-white text-gray-700 hover:border-gray-900'
              }`}
            >
              {option.label}
            </Link>
          ))}
        </div>
      </div>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 py-16 text-center">
          <p className="text-sm text-gray-500">
            No products found in this category yet.
          </p>
          <Link
            href="/shop"
            className="mt-4 inline-flex rounded-full bg-[#021331] px-5 py-2.5 text-xs font-semibold text-white hover:bg-sky-600"
          >
            Browse All Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </>
  );
}

export default function CategoryPage(props: CategoryPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="h-44 rounded-3xl skeleton" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="aspect-square rounded-2xl skeleton" />
              ))}
            </div>
          </div>
        }
      >
        <CategoryContent {...props} />
      </Suspense>
    </div>
  );
}
