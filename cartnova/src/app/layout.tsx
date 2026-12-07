import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import { CartProvider } from '@/context/CartContext';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ToastContainer from '@/components/ui/ToastContainer';
import WhatsAppFloat from '@/components/ui/WhatsAppFloat';
import JsonLd from '@/components/seo/JsonLd';
import {
  buildOpenGraph,
  buildTwitterCard,
  BUSINESS_INFO,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_TITLE,
  SITE_URL,
} from '@/lib/utils';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  alternates: {
    canonical: '/',
  },
  openGraph: buildOpenGraph(SITE_TITLE, SITE_DESCRIPTION, '/'),
  twitter: buildTwitterCard(SITE_TITLE, SITE_DESCRIPTION),
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
};

const organizationJsonLd = {
  '@context': 'https://schema.org',
  '@type': ['Organization', 'OnlineStore'],
  '@id': `${SITE_URL}/#organization`,
  name: SITE_NAME,
  slogan: SITE_TAGLINE,
  url: SITE_URL,
  logo: `${SITE_URL}/logo.png`,
  email: BUSINESS_INFO.email,
  areaServed: 'IN',
  telephone: BUSINESS_INFO.phone,
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Ajmera Shastri Nagar, Nana Mava Main Road',
    addressLocality: 'Rajkot',
    addressRegion: 'GJ',
    addressCountry: 'IN',
  },
  hasMap: BUSINESS_INFO.googleBusiness,
  sameAs: [
    BUSINESS_INFO.facebook,
    BUSINESS_INFO.instagram,
    BUSINESS_INFO.googleBusiness,
  ],
};

const websiteJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: SITE_URL,
  name: SITE_NAME,
  description: SITE_DESCRIPTION,
  publisher: {
    '@id': `${SITE_URL}/#organization`,
  },
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${SITE_URL}/shop?search={search_term_string}`,
    },
    'query-input': 'required name=search_term_string',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="google-adsense-account" content="ca-pub-9041728530401183" />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9041728530401183"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-white text-gray-900 antialiased">
        <Script
          id="gtm-script"
          src="https://www.googletagmanager.com/gtm.js?id=GTM-NMZ5VW3K"
          strategy="beforeInteractive"
        />
        <Script id="gtag-init" strategy="beforeInteractive">
          {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
        </Script>
        <JsonLd data={organizationJsonLd} />
        <JsonLd data={websiteJsonLd} />
        <CartProvider>
          <Suspense
            fallback={
              <div className="h-[101px] w-full border-b border-gray-200 bg-white" />
            }
          >
            <Navbar />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Footer />
          <ToastContainer />
          <Suspense fallback={null}>
            <WhatsAppFloat />
          </Suspense>
        </CartProvider>
      </body>
    </html>
  );
}
