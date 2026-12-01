'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { WhatsAppIcon } from '@/components/ui/SocialIcons';
import { BUSINESS_INFO } from '@/lib/utils';

export default function WhatsAppFloat() {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return null;

  return (
    <a
      href={BUSINESS_INFO.whatsapp}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat on WhatsApp (${BUSINESS_INFO.phone})`}
      title={`Chat on WhatsApp (${BUSINESS_INFO.phone})`}
      className="fixed bottom-5 right-5 z-40 inline-flex h-13 w-13 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-emerald-950/20 hover:bg-[#1ebe5d] hover:scale-105 transition-all"
    >
      <WhatsAppIcon className="h-6 w-6" />
    </a>
  );
}
