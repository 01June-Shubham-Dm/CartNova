import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Award, ShieldCheck, Sparkles, Truck, HeartHandshake, ArrowRight } from 'lucide-react';
import SafeImage from '@/components/ui/SafeImage';
import JsonLd from '@/components/seo/JsonLd';
import { buildOpenGraph, buildTwitterCard, SITE_URL } from '@/lib/utils';

const ABOUT_TITLE = 'About Modern Fashion, Tech and Home Store';
const ABOUT_DESC =
  'Discover CartNova in Rajkot—our story, transparent pricing, curated quality standards, and reliable delivery across fashion, electronics, and home living.';

export const metadata: Metadata = {
  title: ABOUT_TITLE,
  description: ABOUT_DESC,
  alternates: {
    canonical: '/about',
  },
  openGraph: buildOpenGraph(`${ABOUT_TITLE} | CartNova`, ABOUT_DESC, '/about'),
  twitter: buildTwitterCard(`${ABOUT_TITLE} | CartNova`, ABOUT_DESC),
};

const aboutBreadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'About CartNova', item: `${SITE_URL}/about` },
  ],
};

const VALUES = [
  {
    icon: Award,
    title: 'Curated Quality First',
    description:
      'Every garment, gadget, skincare formulation, and home accent undergoes thorough quality checks before entering our catalog.',
  },
  {
    icon: ShieldCheck,
    title: 'Transparent Pricing',
    description:
      'No hidden fees or inflated markups. Clear discounts, instant cart calculations, and honest checkout options.',
  },
  {
    icon: Truck,
    title: 'Reliable Fulfillment',
    description:
      'Fast dispatch across India with free standard shipping on orders over ₹999 and responsive support.',
  },
  {
    icon: HeartHandshake,
    title: 'Customer-First Care',
    description:
      'Easy 7-day returns and dedicated human assistance whenever you need help with sizing, orders, or feedback.',
  },
];

export default function AboutPage() {
  return (
    <div className="bg-white">
      <JsonLd data={aboutBreadcrumbJsonLd} />
      {/* Intro Hero */}
      <section className="border-b border-gray-200 bg-gray-50/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
                About CartNova
              </p>
              <h1 className="mt-2 text-3xl sm:text-5xl font-bold tracking-tight text-[#021331] leading-tight">
                About CartNova: Quality Everyday Essentials
              </h1>
              <p className="mt-5 text-base text-gray-600 leading-relaxed">
                CartNova was founded to replace cluttered online marketplaces with a calm, modern
                multi-category destination. We bring together wardrobe staples, everyday
                technology, clean personal care, footwear, home goods, and family essentials in one
                cohesive store.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-[#021331] px-6 py-3 text-sm font-semibold text-white hover:bg-sky-600 transition-colors"
                >
                  <span>Explore Catalog</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-900 hover:border-gray-900 transition-colors"
                >
                  <span>Contact Our Team</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative aspect-[16/10] overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
                <SafeImage
                  src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1200&h=750&fit=crop"
                  alt="CartNova curated retail studio"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Story, Mission, Vision */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="rounded-2xl border border-gray-200 p-7">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-600">
              <Sparkles className="h-4 w-4" /> Our Story
            </span>
            <h2 className="mt-3 text-xl font-bold text-gray-900">Built for Intentional Living</h2>
            <p className="mt-3 text-sm text-gray-600 leading-relaxed">
              Started by a team of designers and engineers in Rajkot, CartNova set out to curate
              dependable products across eight daily lifestyle categories—eliminating guesswork and
              endless scrolling.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 p-7">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-600">
              Our Mission
            </span>
            <h2 className="mt-3 text-xl font-bold text-gray-900">Quality Without Compromise</h2>
            <p className="mt-3 text-sm text-gray-600 leading-relaxed">
              To deliver thoughtfully crafted apparel, electronics, beauty, and home essentials at
              fair prices—backed by seamless browsing, accurate inventory, and dependable delivery.
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 p-7">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-600">
              Our Vision
            </span>
            <h2 className="mt-3 text-xl font-bold text-gray-900">Modern Commerce Standard</h2>
            <p className="mt-3 text-sm text-gray-600 leading-relaxed">
              To become India&apos;s most trusted editorial multi-category storefront where every
              product page, journal guide, and post-purchase moment feels effortless.
            </p>
          </div>
        </div>
      </section>

      {/* Why Choose CartNova / Values */}
      <section className="bg-gray-50 border-t border-gray-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
              Why Choose CartNova
            </p>
            <h2 className="mt-1 text-3xl font-bold tracking-tight text-gray-900">
              Our Core Values
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {VALUES.map((val) => {
              const Icon = val.icon;
              return (
                <div
                  key={val.title}
                  className="rounded-2xl border border-gray-200 bg-white p-6"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-900 text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-gray-900">{val.title}</h3>
                  <p className="mt-2 text-sm text-gray-600 leading-relaxed">{val.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
