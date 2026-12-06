import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { getProductBySlug } from '@/lib/data';
import { getEffectivePrice, getPrimaryImage, SITE_NAME, SITE_URL } from '@/lib/utils';
import ProductDetailClient from '@/components/product/ProductDetailClient';
import ReviewSection from '@/components/product/ReviewSection';
import ProductCard from '@/components/product/ProductCard';
import JsonLd from '@/components/seo/JsonLd';

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await getProductBySlug(slug);

  if (!product) {
    return {
      title: 'Product Details',
      alternates: { canonical: `/shop/${slug}` },
    };
  }

  const image = getPrimaryImage(product);

  return {
    title: product.name,
    description: product.description.slice(0, 160),
    alternates: {
      canonical: `/shop/${product.slug}`,
    },
    openGraph: {
      title: `${product.name} | ${SITE_NAME}`,
      description: product.description.slice(0, 160),
      images: [{ url: image, alt: product.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} | ${SITE_NAME}`,
      description: product.description.slice(0, 160),
      images: [image],
    },
  };
}

async function ProductContent({ params }: ProductPageProps) {
  const { slug } = await params;
  const { product, reviews, related } = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

  const productUrl = `${SITE_URL}/shop/${product.slug}`;
  const effectivePrice = getEffectivePrice(product);

  const productJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    sku: product.id,
    image: (product.images || []).map((img) => img.url),
    ...(product.category?.name ? { category: product.category.name } : {}),
    brand: {
      '@type': 'Brand',
      name: SITE_NAME,
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'INR',
      price: effectivePrice,
      itemCondition: 'https://schema.org/NewCondition',
      availability:
        product.stock > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
  };

  if (reviews.length > 0) {
    productJsonLd.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: averageRating.toFixed(1),
      reviewCount: reviews.length,
    };
  }

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE_URL}/shop` },
      ...(product.category
        ? [
            {
              '@type': 'ListItem',
              position: 3,
              name: product.category.name,
              item: `${SITE_URL}/categories/${product.category.slug}`,
            },
            {
              '@type': 'ListItem',
              position: 4,
              name: product.name,
              item: productUrl,
            },
          ]
        : [
            {
              '@type': 'ListItem',
              position: 3,
              name: product.name,
              item: productUrl,
            },
          ]),
    ],
  };

  return (
    <>
      <JsonLd data={productJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-gray-500 mb-8">
        <Link href="/" className="hover:text-gray-900">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/shop" className="hover:text-gray-900">
          Shop
        </Link>
        {product.category && (
          <>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href={`/categories/${product.category.slug}`} className="hover:text-gray-900">
              {product.category.name}
            </Link>
          </>
        )}
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-gray-900">{product.name}</span>
      </nav>

      <ProductDetailClient
        product={product}
        averageRating={averageRating}
        reviewCount={reviews.length}
        productUrl={productUrl}
      />

      {/* Reviews */}
      <ReviewSection productId={product.id} initialReviews={reviews} />

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-gray-200">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
                You May Also Like
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-gray-900">
                Related Products
              </h2>
            </div>
            {product.category && (
              <Link
                href={`/categories/${product.category.slug}`}
                className="text-sm font-semibold text-gray-900 hover:text-sky-600"
              >
                Explore Category →
              </Link>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default function ProductDetailPage({ params }: ProductPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <Suspense
        fallback={
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <div className="aspect-square rounded-3xl skeleton" />
            <div className="space-y-4">
              <div className="h-6 w-32 rounded skeleton" />
              <div className="h-10 w-3/4 rounded skeleton" />
              <div className="h-8 w-40 rounded skeleton" />
              <div className="h-28 w-full rounded skeleton" />
            </div>
          </div>
        }
      >
        <ProductContent params={params} />
      </Suspense>
    </div>
  );
}
