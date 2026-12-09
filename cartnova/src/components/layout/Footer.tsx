import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Mail, Phone, MapPin } from 'lucide-react';
import {
  FacebookIcon,
  InstagramIcon,
  WhatsAppIcon,
  GoogleBusinessIcon,
} from '@/components/ui/SocialIcons';
import BrandWordmark from '@/components/ui/BrandWordmark';
import { BUSINESS_INFO, SITE_NAME, SITE_TAGLINE } from '@/lib/utils';

const CATEGORIES = [
  { name: "Men's Fashion", slug: 'mens-fashion' },
  { name: "Women's Fashion", slug: 'womens-fashion' },
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Beauty & Personal Care', slug: 'beauty-personal-care' },
  { name: 'Home & Living', slug: 'home-living' },
  { name: 'Shoes & Footwear', slug: 'shoes-footwear' },
  { name: 'Accessories', slug: 'accessories' },
  { name: 'Kids Collection', slug: 'kids-collection' },
];

export default function Footer() {
  return (
    <footer className="border-t border-[#0d2853] bg-[#021331] text-gray-300">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div>
            <Link href="/" className="inline-flex items-center gap-3">
              <Image
                src="/logo.png"
                alt="CartNova Logo"
                width={52}
                height={52}
                className="h-12 w-12 rounded-full object-cover border border-sky-400/30 shadow-sm shrink-0"
              />
              <BrandWordmark variant="dark" className="text-xl leading-none" />
            </Link>
            <p className="mt-3 text-sm font-medium text-white">{SITE_TAGLINE}</p>
            <p className="mt-3 text-sm text-gray-400 leading-relaxed">
              Curated fashion, technology, home architecture, and lifestyle essentials crafted for
              modern living.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <a
                href={BUSINESS_INFO.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow CartNova on Facebook"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-800 text-gray-300 hover:border-white hover:bg-white hover:text-gray-950 transition-colors"
              >
                <FacebookIcon className="h-4 w-4" />
              </a>
              <a
                href={BUSINESS_INFO.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow CartNova on Instagram"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-800 text-gray-300 hover:border-white hover:bg-white hover:text-gray-950 transition-colors"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
              <a
                href={BUSINESS_INFO.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat with CartNova on WhatsApp"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-800 text-gray-300 hover:border-[#25D366] hover:bg-[#25D366] hover:text-white transition-colors"
              >
                <WhatsAppIcon className="h-4 w-4" />
              </a>
              <a
                href={BUSINESS_INFO.googleBusiness}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="View CartNova Google Business Profile"
                title="Google Business Profile"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gray-800 text-gray-300 hover:border-white hover:bg-white hover:text-gray-950 transition-colors"
              >
                <GoogleBusinessIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Shop Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {CATEGORIES.map((cat) => (
                <li key={cat.slug}>
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Explore & Support */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Explore &amp; Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/shop" className="text-gray-400 hover:text-white transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?deals=true"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Special Offers
                </Link>
              </li>
              <li>
                <Link href="/blog" className="text-gray-400 hover:text-white transition-colors">
                  Editorial Blog
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-gray-400 hover:text-white transition-colors">
                  About CartNova
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-gray-400 hover:text-white transition-colors">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  href="/policies#privacy"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies#terms"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link
                  href="/policies#shipping"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/policies#returns"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Returns &amp; Refund Policy
                </Link>
              </li>
              <li>
                <Link href="/cart" className="text-gray-400 hover:text-white transition-colors">
                  Shopping Cart
                </Link>
              </li>
              <li>
                <Link
                  href="/auth/login"
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  Customer Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Get in Touch
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-gray-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
                <span>{BUSINESS_INFO.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-sky-400 shrink-0" />
                <a
                  href={`tel:${BUSINESS_INFO.phone.replace(/\s+/g, '')}`}
                  className="hover:text-white"
                >
                  {BUSINESS_INFO.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-sky-400 shrink-0" />
                <a href={`mailto:${BUSINESS_INFO.email}`} className="hover:text-white">
                  {BUSINESS_INFO.email}
                </a>
              </li>
            </ul>

            <div className="mt-6 rounded-xl border border-[#0d2853] bg-[#061c42]/70 p-3.5">
              <p className="text-xs font-medium text-white">Accepted Payments</p>
              <p className="mt-1 text-xs text-gray-400">
                Cash on Delivery (COD) • Razorpay Gateway Ready
              </p>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-[#0d2853] pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-400">
          <p>© 2026 {SITE_NAME}. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/sitemap.xml" className="hover:text-gray-300">
              Sitemap
            </Link>
            <Link href="/llms.txt" className="hover:text-gray-300">
              llms.txt
            </Link>
            <Link href="/contact" className="hover:text-gray-300">
              Help Center
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
