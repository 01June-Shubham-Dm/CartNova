import React from 'react';
import type { Metadata } from 'next';
import { Mail, Phone, MapPin, Clock } from 'lucide-react';
import {
  FacebookIcon,
  InstagramIcon,
  WhatsAppIcon,
  GoogleBusinessIcon,
} from '@/components/ui/SocialIcons';
import JsonLd from '@/components/seo/JsonLd';
import { buildOpenGraph, buildTwitterCard, BUSINESS_INFO, SITE_URL } from '@/lib/utils';
import ContactForm from '@/components/contact/ContactForm';

const CONTACT_TITLE = 'Contact Customer Support and Rajkot Store';
const CONTACT_DESC =
  'Contact CartNova customer support in Rajkot by phone, email, or WhatsApp, view business hours, and find directions to our Nana Mava Main Road store.';

export const metadata: Metadata = {
  title: CONTACT_TITLE,
  description: CONTACT_DESC,
  alternates: {
    canonical: '/contact',
  },
  openGraph: buildOpenGraph(`${CONTACT_TITLE} | CartNova`, CONTACT_DESC, '/contact'),
  twitter: buildTwitterCard(`${CONTACT_TITLE} | CartNova`, CONTACT_DESC),
};

const contactPageJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ContactPage',
  name: `${CONTACT_TITLE} | CartNova`,
  description: CONTACT_DESC,
  url: `${SITE_URL}/contact`,
};

const contactBreadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Contact Us', item: `${SITE_URL}/contact` },
  ],
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <JsonLd data={contactPageJsonLd} />
      <JsonLd data={contactBreadcrumbJsonLd} />
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
          Customer Support
        </p>
        <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
          Get in Touch
        </h1>
        <p className="mt-2 text-sm sm:text-base text-gray-600">
          Questions about orders, sizing, partnerships, or returns? Write to us and our team will
          respond promptly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
        {/* Contact Details & Socials */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-6 sm:p-8 space-y-5">
            <h2 className="text-lg font-bold text-gray-900">Contact Information</h2>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-gray-900">Business Email</p>
                  <a
                    href={`mailto:${BUSINESS_INFO.email}`}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    {BUSINESS_INFO.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-gray-900">Phone</p>
                  <a
                    href={`tel:${BUSINESS_INFO.phone.replace(/\s+/g, '')}`}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    {BUSINESS_INFO.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <WhatsAppIcon className="h-5 w-5 text-[#25D366] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-gray-900">WhatsApp</p>
                  <a
                    href={BUSINESS_INFO.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-700 font-medium hover:underline"
                  >
                    {BUSINESS_INFO.phone} (Chat Now)
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-gray-900">Store &amp; Office Address</p>
                  <p className="text-gray-600">{BUSINESS_INFO.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="h-5 w-5 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-gray-900">Support Hours</p>
                  <p className="text-gray-600">{BUSINESS_INFO.hours}</p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-200">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-3">
                Follow Us on Social Media
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={BUSINESS_INFO.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-900 hover:border-gray-900 hover:bg-gray-900 hover:text-white transition-colors"
                >
                  <FacebookIcon className="h-4 w-4" />
                  <span>Facebook</span>
                </a>
                <a
                  href={BUSINESS_INFO.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-900 hover:border-gray-900 hover:bg-gray-900 hover:text-white transition-colors"
                >
                  <InstagramIcon className="h-4 w-4" />
                  <span>Instagram</span>
                </a>
                <a
                  href={BUSINESS_INFO.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-900 hover:border-[#25D366] hover:bg-[#25D366] hover:text-white transition-colors"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  <span>WhatsApp</span>
                </a>
                <a
                  href={BUSINESS_INFO.googleBusiness}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-900 hover:border-sky-600 hover:bg-sky-600 hover:text-white transition-colors"
                >
                  <GoogleBusinessIcon className="h-4 w-4" />
                  <span>Google Business</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-1">Send Us a Message</h2>
            <p className="text-sm text-gray-500 mb-6">
              All inquiries are securely saved for our support team.
            </p>
            <ContactForm />
          </div>
        </div>
      </div>

      {/* Google Maps Location Section */}
      <section className="mt-14">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Visit Our Flagship Studio</h2>
            <p className="text-sm text-gray-600 mt-1">{BUSINESS_INFO.address}</p>
          </div>
          <a
            href={BUSINESS_INFO.googleBusiness}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-900 hover:border-sky-600 hover:bg-sky-600 hover:text-white transition-colors"
          >
            <GoogleBusinessIcon className="h-4 w-4" />
            <span>View Google Business Profile →</span>
          </a>
        </div>
        <div className="overflow-hidden rounded-3xl border border-gray-200 bg-gray-100 h-80 sm:h-96">
          <iframe
            title="CartNova Flagship Location Map"
            src="https://www.google.com/maps?q=Ajmera+Shastri+Nagar,+Nana+Mava+Main+Road,+Rajkot,+Gujarat&output=embed"
            className="w-full h-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </div>
  );
}
