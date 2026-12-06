import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { getCategories, getProducts } from '@/lib/data';
import ShopFilters from '@/components/product/ShopFilters';
import ProductCard from '@/components/product/ProductCard';
import JsonLd from '@/components/seo/JsonLd';
import { buildOpenGraph, buildTwitterCard, SITE_URL } from '@/lib/utils';

const SHOP_TITLE = 'Shop Fashion, Electronics, Beauty and Deals';
const SHOP_DESC =
  'Explore the complete CartNova catalog of fashion, electronics, beauty, footwear, accessories, home living, and kids essentials with fast delivery.';

export const metadata: Metadata = {
  title: SHOP_TITLE,
  description: SHOP_DESC,
  alternates: {
    canonical: '/shop',
  },
  openGraph: buildOpenGraph(`${SHOP_TITLE} | CartNova`, SHOP_DESC, '/shop'),
  twitter: buildTwitterCard(`${SHOP_TITLE} | CartNova`, SHOP_DESC),
};

const shopJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: `${SHOP_TITLE} | CartNova`,
  description: SHOP_DESC,
  url: `${SITE_URL}/shop`,
};

const shopBreadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE_URL}/shop` },
  ],
};

interface ShopPageProps {
  searchParams: Promise<{
    category?: string;
    search?: string;
    sort?: 'newest' | 'price-asc' | 'price-desc' | 'discount' | 'featured';
    minPrice?: string;
    maxPrice?: string;
    deals?: string;
  }>;
}

async function ShopContent({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const minPrice = params.minPrice ? Number(params.minPrice) : undefined;
  const maxPrice = params.maxPrice ? Number(params.maxPrice) : undefined;

  const [{ categories }, { products, configured }] = await Promise.all([
    getCategories(),
    getProducts({
      categorySlug: params.category,
      search: params.search,
      sort: params.sort || 'newest',
      minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
      maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
      dealsOnly: params.deals === 'true',
    }),
  ]);

  return (
    <div className="space-y-8">
      <ShopFilters categories={categories} totalCount={products.length} />

      {!configured ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
          <p className="text-sm font-medium text-amber-900">
            Configure Supabase in <code className="font-mono">.env.local</code> and seed your
            database to browse live products.
          </p>
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 py-16 px-4 text-center">
          <h2 className="text-lg font-semibold text-gray-900">No matching products found</h2>
          <p className="mt-1 text-sm text-gray-500">
            Try clearing some filters or searching with a broader term.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ShopPage({ searchParams }: ShopPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <JsonLd data={shopJsonLd} />
      <JsonLd data={shopBreadcrumbJsonLd} />
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
          Curated Catalog
        </p>
        <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
          Shop All Products
        </h1>
        <p className="mt-2 text-sm sm:text-base text-gray-600">
          Filter across 8 lifestyle categories, compare discounts, and find your next favorite item.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="rounded-2xl border border-gray-100 p-4 space-y-3">
                <div className="aspect-square rounded-xl skeleton" />
                <div className="h-4 w-3/4 rounded skeleton" />
                <div className="h-4 w-1/3 rounded skeleton" />
              </div>
            ))}
          </div>
        }
      >
        <ShopContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
