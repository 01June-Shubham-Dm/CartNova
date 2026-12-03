import React, { Suspense } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Truck,
  ShieldCheck,
  CreditCard,
  RotateCcw,
  Sparkles,
  Star,
  AlertTriangle,
} from 'lucide-react';
import { getCategories, getProducts } from '@/lib/data';
import { PLACEHOLDER_CATEGORY } from '@/lib/utils';
import ProductCard from '@/components/product/ProductCard';
import NewsletterForm from '@/components/home/NewsletterForm';
import SafeImage from '@/components/ui/SafeImage';

const TESTIMONIALS = [
  {
    name: 'Ananya Sharma',
    city: 'Mumbai',
    quote:
      'CartNova has completely streamlined how I shop. The quality of their linen shirts and wireless audio gear feels thoughtfully curated.',
  },
  {
    name: 'Karthik Rao',
    city: 'Bengaluru',
    quote:
      'Super crisp interface, transparent pricing, and fast dispatch. My Mechanical Keyboard arrived neatly packed in under 48 hours.',
  },
  {
    name: 'Meera Nair',
    city: 'Delhi',
    quote:
      'Love that I can grab skincare staples, home candles, and gifts for my kids in one clean checkout without clutter.',
  },
];

function SectionSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="rounded-2xl border border-gray-100 p-4 space-y-3">
            <div className="aspect-square rounded-xl skeleton" />
            <div className="h-4 w-2/3 rounded skeleton" />
            <div className="h-4 w-1/3 rounded skeleton" />
          </div>
        ))}
      </div>
    </div>
  );
}

async function CatalogSections() {
  const [
    { categories, configured },
    { products: trendingRaw },
    { products: bestsellersRaw },
    { products: arrivalsRaw },
    { products: dealsRaw },
  ] = await Promise.all([
    getCategories(),
    getProducts({ trendingOnly: true, limit: 12 }),
    getProducts({ bestsellerOnly: true, limit: 12 }),
    getProducts({ sort: 'newest', limit: 16 }),
    getProducts({ dealsOnly: true, sort: 'discount', limit: 12 }),
  ]);

  const usedIds = new Set<string>();
  const catCounts = new Map<string, number>();
  const pickHomeProducts = (list: typeof trendingRaw, count = 4) => {
    const picked: typeof trendingRaw = [];
    const rowCats = new Set<string>();
    for (const item of list) {
      if (picked.length >= count) break;
      const catKey = item.category_id || item.category?.slug || 'uncategorized';
      if (usedIds.has(item.id) || rowCats.has(catKey) || (catCounts.get(catKey) || 0) >= 2) {
        continue;
      }
      usedIds.add(item.id);
      rowCats.add(catKey);
      catCounts.set(catKey, (catCounts.get(catKey) || 0) + 1);
      picked.push(item);
    }
    if (picked.length < count) {
      for (const item of list) {
        if (picked.length >= count) break;
        if (usedIds.has(item.id)) continue;
        usedIds.add(item.id);
        picked.push(item);
      }
    }
    return picked.length > 0 ? picked : list.slice(0, count);
  };

  const trending = pickHomeProducts(trendingRaw, 4);
  const deals = pickHomeProducts(dealsRaw, 4);
  const bestsellers = pickHomeProducts(bestsellersRaw, 4);
  const arrivals = pickHomeProducts(arrivalsRaw, 4);

  if (!configured) {
    return (
      <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 sm:p-8 flex flex-col sm:flex-row items-start gap-4">
          <AlertTriangle className="h-6 w-6 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Connect Supabase to Load Live Products &amp; Categories
            </h2>
            <p className="mt-1.5 text-sm text-gray-700 leading-relaxed">
              CartNova is connected to a PostgreSQL schema via Supabase. Copy{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                .env.local.example
              </code>{' '}
              to{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                .env.local
              </code>
              , add your Supabase project keys, and run{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                supabase/schema.sql
              </code>{' '}
              +{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
                supabase/seed.sql
              </code>{' '}
              to populate all 8 categories, 32 products, and blog articles.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      {/* Shop by Category */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
              Explore Collections
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              Shop Fashion, Beauty &amp; Home Living Categories
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-900 hover:text-sky-600 transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="group relative overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 aspect-[4/5] sm:aspect-square flex flex-col justify-end p-4 sm:p-5 transition-all hover:shadow-xl hover:-translate-y-1"
            >
              <SafeImage
                src={cat.image_url || PLACEHOLDER_CATEGORY}
                alt={cat.name}
                fill
                sizes="(max-width: 640px) 50vw, 25vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#021331]/85 via-[#021331]/25 to-transparent" />
              <div className="relative z-10">
                <h3 className="text-sm sm:text-base font-bold text-white">{cat.name}</h3>
                <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-gray-200 group-hover:text-sky-300">
                  Explore <ArrowRight className="h-3 w-3" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Trending Products */}
      <section className="bg-gray-50/70 border-y border-gray-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
                Curated Highlights
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                Trending Electronics &amp; Style Highlights
              </h2>
            </div>
            <Link
              href="/shop?sort=featured"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-900 hover:text-sky-600 transition-colors"
            >
              <span>Shop Trending</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {trending.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Special Offers Banner + Products */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="rounded-3xl bg-[#021331] text-white p-8 sm:p-12 mb-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
              <Sparkles className="h-3.5 w-3.5" /> Limited Time Offers
            </span>
            <h2 className="mt-4 text-2xl sm:text-4xl font-bold tracking-tight">
              Save Up to 35% Across Fashion &amp; Home Living
            </h2>
            <p className="mt-3 text-sm sm:text-base text-gray-300">
              Handpicked price drops at CartNova Store across tailored fashion, wireless electronics,
              skincare rituals, and home living favorites.
            </p>
          </div>
          <Link
            href="/shop?deals=true"
            className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold text-[#021331] hover:bg-sky-600 hover:text-white transition-colors"
          >
            <span>Explore All Offers</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {deals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Best Sellers */}
      <section className="bg-gray-50/70 border-y border-gray-100">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
                Most Loved
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                Best Sellers in Electronics &amp; Home Living
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-900 hover:text-sky-600 transition-colors"
            >
              <span>Browse All</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {bestsellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* New Arrivals */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
              Just Dropped
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              New Arrivals at CartNova Store
            </h2>
          </div>
          <Link
            href="/shop?sort=newest"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-900 hover:text-sky-600 transition-colors"
          >
            <span>See What&apos;s New</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {arrivals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <div className="bg-white">
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-gray-200 bg-gradient-to-br from-white via-slate-50 to-sky-50/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 animate-fade-in">
              <span className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-1.5 text-xs font-semibold tracking-wide text-[#021331] shadow-sm">
                <span className="h-2 w-2 rounded-full bg-sky-600" />
                CartNova Store • Up to 35% Off Select Categories
              </span>
              <h1 className="mt-6 text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#021331] leading-[1.08]">
                Your Style. Your Choice.{' '}
                <span className="bg-gradient-to-r from-[#0d2853] via-[#0284c7] to-[#14b8a6] bg-clip-text text-transparent">
                  Your Store.
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base sm:text-lg text-gray-600 leading-relaxed">
                Shop curated fashion, footwear, electronics, beauty, and home living essentials at
                CartNova Store—built for one effortless shopping experience.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-[#021331] px-7 py-3.5 text-sm font-semibold text-white hover:bg-sky-600 transition-colors shadow-lg shadow-sky-950/10"
                >
                  <span>Shop Now</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/shop?deals=true"
                  className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white px-7 py-3.5 text-sm font-semibold text-gray-900 hover:border-gray-900 transition-colors"
                >
                  <span>View Special Offers</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                  <SafeImage
                    src="https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&h=750&fit=crop"
                    alt="CartNova fashion collection"
                    fill
                    priority
                    sizes="(max-width: 1024px) 50vw, 22vw"
                    className="object-cover"
                  />
                </div>
              </div>
              <div className="space-y-4 pt-8">
                <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                  <SafeImage
                    src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&h=750&fit=crop"
                    alt="CartNova wireless electronics"
                    fill
                    priority
                    sizes="(max-width: 1024px) 50vw, 22vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value Propositions */}
      <section className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-center gap-3">
              <Truck className="h-5 w-5 text-gray-900 shrink-0" />
              <div>
                <p className="text-xs sm:text-sm font-semibold text-gray-900">Free Shipping</p>
                <p className="text-xs text-gray-500">On all orders above ₹999</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-gray-900 shrink-0" />
              <div>
                <p className="text-xs sm:text-sm font-semibold text-gray-900">Authentic Quality</p>
                <p className="text-xs text-gray-500">Curated &amp; quality-checked</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <CreditCard className="h-5 w-5 text-gray-900 shrink-0" />
              <div>
                <p className="text-xs sm:text-sm font-semibold text-gray-900">Flexible Payments</p>
                <p className="text-xs text-gray-500">COD &amp; Razorpay ready</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <RotateCcw className="h-5 w-5 text-gray-900 shrink-0" />
              <div>
                <p className="text-xs sm:text-sm font-semibold text-gray-900">Easy Returns</p>
                <p className="text-xs text-gray-500">Hassle-free 7-day support</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Database Catalog Sections */}
      <Suspense fallback={<SectionSkeleton />}>
        <CatalogSections />
      </Suspense>

      {/* Customer Testimonials */}
      <section className="bg-gray-50 border-t border-gray-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
              Trusted by Shoppers
            </p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
              What CartNova Store Shoppers Say
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((item) => (
              <div
                key={item.name}
                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
              >
                <div className="flex items-center gap-1 mb-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-gray-700 leading-relaxed">&ldquo;{item.quote}&rdquo;</p>
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <p className="text-sm font-semibold text-gray-900">{item.name}</p>
                  <p className="text-xs text-gray-500">{item.city}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter Section */}
      <section className="border-t border-gray-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="rounded-3xl border border-gray-200 bg-gray-50 px-6 py-12 sm:px-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-lg">
              <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
                Stay Informed
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                Join the CartNova Store Club
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Subscribe for early access to seasonal launches, editorial style guides, and
                subscriber-only promotions.
              </p>
            </div>
            <NewsletterForm />
          </div>
        </div>
      </section>
    </div>
  );
}
