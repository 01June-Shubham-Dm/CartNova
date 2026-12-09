import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/seo/JsonLd';
import { buildOpenGraph, buildTwitterCard, BUSINESS_INFO, SITE_URL } from '@/lib/utils';

const POLICIES_TITLE = 'Store Policies — Privacy, Terms, Shipping & Returns';
const POLICIES_DESC =
  "Read CartNova India's Privacy Policy, Terms of Service, Shipping Policy (free delivery over ₹999), and Returns & Refund Policy for online orders.";

export const metadata: Metadata = {
  title: POLICIES_TITLE,
  description: POLICIES_DESC,
  alternates: {
    canonical: '/policies',
  },
  openGraph: buildOpenGraph(`${POLICIES_TITLE} | CartNova`, POLICIES_DESC, '/policies'),
  twitter: buildTwitterCard(`${POLICIES_TITLE} | CartNova`, POLICIES_DESC),
};

const policiesWebPageJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: `${POLICIES_TITLE} | CartNova`,
  description: POLICIES_DESC,
  url: `${SITE_URL}/policies`,
};

const policiesBreadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Store Policies', item: `${SITE_URL}/policies` },
  ],
};

export default function PoliciesPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <JsonLd data={policiesWebPageJsonLd} />
      <JsonLd data={policiesBreadcrumbJsonLd} />

      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-gray-500 mb-4">
        <Link href="/" className="hover:text-gray-900">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-gray-900">Policies</span>
      </nav>

      <header className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
          Customer Care &amp; Legal
        </p>
        <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
          CartNova Store Policies
        </h1>
        <p className="mt-3 text-sm sm:text-base text-gray-600 leading-relaxed max-w-3xl">
          Clear policies covering customer privacy, terms of service, Pan-India shipping, and
          returns or refunds for orders placed on CartNova. Last updated: December 9, 2026.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {[
            { href: '#privacy', label: 'Privacy Policy' },
            { href: '#terms', label: 'Terms of Service' },
            { href: '#shipping', label: 'Shipping Policy' },
            { href: '#returns', label: 'Returns & Refund Policy' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-900 hover:bg-gray-900 hover:text-white hover:border-gray-900 transition-colors"
            >
              {item.label}
            </a>
          ))}
        </div>
      </header>

      <div className="space-y-8">
        <section
          id="privacy"
          className="scroll-mt-24 rounded-3xl border border-gray-200 bg-white p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-gray-200">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
                Section 01
              </p>
              <h2 className="mt-1 text-2xl font-bold text-gray-900">Privacy Policy</h2>
            </div>
            <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
              Data Protection
            </span>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed mb-4">
            CartNova ([Registered Legal Business Name, e.g., Proprietorship / Private Limited])
            respects your privacy and handles personal information submitted through our storefront in
            accordance with applicable Indian data protection and e-commerce regulations.
          </p>
          <h3 className="text-base font-semibold text-gray-900 mt-5 mb-2">
            1. Information We Collect
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-700">
            <li>
              <strong>Order &amp; Contact Details:</strong> Full name, email address, phone number,
              shipping street address, city, and PIN code collected during checkout or contact form
              submissions.
            </li>
            <li>
              <strong>Transaction Metadata:</strong> Selected payment method (Cash on Delivery or
              Razorpay payment reference) and order history. Payment card or UPI credentials are
              processed directly through Razorpay and are not stored in plaintext on our website.
            </li>
            <li>
              <strong>Technical &amp; Preferences Data:</strong> Essential browser storage for cart
              functionality, alongside analytics and advertising signals from Google Tag Manager and
              Google AdSense.
            </li>
          </ul>
          <h3 className="text-base font-semibold text-gray-900 mt-5 mb-2">
            2. Cookies, Analytics &amp; Usage
          </h3>
          <p className="text-sm text-gray-700 leading-relaxed mb-3">
            We use essential browser storage to retain your shopping cart items, combined with cookies
            and measurement tags managed via Google Tag Manager and Google AdSense. You may adjust
            or disable non-essential cookies anytime in your browser settings.
          </p>
          <h3 className="text-base font-semibold text-gray-900 mt-5 mb-2">
            3. Privacy Inquiries &amp; Grievance Contact
          </h3>
          <p className="text-sm text-gray-700 leading-relaxed">
            To request data correction or deletion (subject to [Statutory Retention Period, e.g.,
            tax &amp; billing records retention]), contact{' '}
            <strong>[Grievance Officer Name]</strong> at{' '}
            <a href={`mailto:${BUSINESS_INFO.email}`} className="text-sky-600 underline">
              {BUSINESS_INFO.email}
            </a>{' '}
            or {BUSINESS_INFO.phone} ({BUSINESS_INFO.hours}).
          </p>
        </section>

        <section
          id="terms"
          className="scroll-mt-24 rounded-3xl border border-gray-200 bg-white p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-gray-200">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
                Section 02
              </p>
              <h2 className="mt-1 text-2xl font-bold text-gray-900">Terms of Service</h2>
            </div>
            <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
              Store Usage
            </span>
          </div>
          <p className="text-sm text-gray-700 leading-relaxed mb-4">
            By accessing or ordering from CartNova, you agree to the following terms governing use
            of our website, clothing and lifestyle product listings, payments, and customer orders.
          </p>
          <h3 className="text-base font-semibold text-gray-900 mt-5 mb-2">
            1. Eligibility, Products &amp; Pricing
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-700">
            <li>
              <strong>Eligibility:</strong> Purchases may be placed by individuals legally capable
              of entering a binding contract under the Indian Contract Act, 1872 (18+ years).
            </li>
            <li>
              <strong>Product Presentation:</strong> Product photos and apparel descriptions are
              shown accurately; minor shade variations can occur due to photography lighting or device
              displays.
            </li>
            <li>
              <strong>Pricing &amp; Taxes:</strong> All prices are listed in Indian Rupees (INR).{' '}
              [Confirm GST status: e.g., Prices shown are inclusive of applicable GST.] We reserve
              the right to cancel orders affected by verified pricing errors prior to dispatch.
            </li>
          </ul>
          <h3 className="text-base font-semibold text-gray-900 mt-5 mb-2">
            2. Orders, Payments &amp; Governing Law
          </h3>
          <p className="text-sm text-gray-700 leading-relaxed">
            CartNova accepts Cash on Delivery (COD) and online payments via Razorpay. Customers are
            responsible for accurate shipping addresses and phone numbers. Any disputes are subject
            to applicable laws of India and jurisdiction of courts in{' '}
            <strong>[Jurisdiction City/State, e.g., Rajkot, Gujarat]</strong>.
          </p>
        </section>

        <section
          id="shipping"
          className="scroll-mt-24 rounded-3xl border border-gray-200 bg-white p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-gray-200">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
                Section 03
              </p>
              <h2 className="mt-1 text-2xl font-bold text-gray-900">Shipping Policy</h2>
            </div>
            <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
              India Delivery
            </span>
          </div>
          <h3 className="text-base font-semibold text-gray-900 mt-2 mb-2">
            1. Shipping Charges (Verified Store Policy)
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-700">
            <li>
              <strong>Orders Over ₹999:</strong> Free express shipping across serviceable PIN codes.
            </li>
            <li>
              <strong>Orders Below ₹999:</strong> Flat ₹99 shipping charge displayed transparently at
              checkout.
            </li>
            <li>
              <strong>Additional COD / Remote Charges:</strong> [Specify whether COD fees apply or
              none.]
            </li>
          </ul>
          <h3 className="text-base font-semibold text-gray-900 mt-5 mb-2">
            2. Dispatch Timelines, Couriers &amp; Tracking
          </h3>
          <p className="text-sm text-gray-700 leading-relaxed">
            Confirmed orders are packed and dispatched from our Rajkot fulfillment location within{' '}
            <strong>[Processing Time, e.g., 1–2 business days]</strong> via{' '}
            <strong>[Courier Partner(s)]</strong>. Estimated transit time is{' '}
            <strong>[Metro Delivery Estimate]</strong> for metro cities and{' '}
            <strong>[Rest of India Delivery Estimate]</strong> for other regions. Tracking links are
            shared via [Email / WhatsApp / SMS] after dispatch.
          </p>
        </section>

        <section
          id="returns"
          className="scroll-mt-24 rounded-3xl border border-gray-200 bg-white p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-gray-200">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
                Section 04
              </p>
              <h2 className="mt-1 text-2xl font-bold text-gray-900">Returns &amp; Refund Policy</h2>
            </div>
            <span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700">
              7-Day Support
            </span>
          </div>
          <h3 className="text-base font-semibold text-gray-900 mt-2 mb-2">
            1. Return Eligibility &amp; Apparel Conditions
          </h3>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-700">
            <li>
              CartNova provides <strong>7-day customer return support</strong> after order delivery
              ([Confirm exact return eligibility terms before launch]).
            </li>
            <li>
              Clothing and accessories must be unused, unwashed, unaltered, with all original tags,
              brand labels, and invoice packaging intact.
            </li>
            <li>
              <strong>Non-Returnable Exceptions:</strong> [List hygiene/non-returnable items such as
              opened beauty products, fragrances, innerwear, or customized orders.]
            </li>
          </ul>
          <h3 className="text-base font-semibold text-gray-900 mt-5 mb-2">
            2. Cancellations, Damaged Items &amp; Refunds
          </h3>
          <p className="text-sm text-gray-700 leading-relaxed">
            Orders may be cancelled prior to dispatch by contacting {BUSINESS_INFO.phone} or{' '}
            {BUSINESS_INFO.email}. Damaged, defective, or incorrect items should be reported within{' '}
            <strong>[Reporting Window, e.g., 48 hours of delivery]</strong> with package photos. Once
            returned items clear quality check, refunds are processed within{' '}
            <strong>[Refund Timeline, e.g., 5–7 business days]</strong> to the original Razorpay
            source (or [Bank Account / UPI] for COD orders).
          </p>
        </section>
      </div>
    </div>
  );
}
