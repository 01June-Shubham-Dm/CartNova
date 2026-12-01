import React, { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { getAuthSession } from '@/lib/auth';
import AdminSidebar from '@/components/admin/AdminSidebar';

export const metadata = {
  title: 'Admin Dashboard',
  robots: { index: false, follow: false },
};

async function AdminGate({ children }: { children: React.ReactNode }) {
  const { user, profile } = await getAuthSession();

  if (!user) {
    redirect('/auth/login?redirect=/admin');
  }

  if (!profile || profile.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-2xl font-bold text-gray-900">Administrator Access Required</h1>
        <p className="mt-2 text-sm text-gray-600 leading-relaxed">
          Signed in as <span className="font-semibold text-gray-900">{user.email}</span>, which
          currently has the <code className="rounded bg-gray-100 px-1.5 py-0.5">customer</code>{' '}
          role. To enable admin access in Supabase, run:
        </p>
        <pre className="mt-4 rounded-xl bg-gray-950 p-4 text-left text-xs text-gray-100 overflow-x-auto">
          {`UPDATE public.profiles SET role = 'admin' WHERE email = '${user.email}';`}
        </pre>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full bg-[#021331] px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-600"
        >
          Return to Storefront
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-105px)] flex flex-col lg:flex-row bg-white">
      <AdminSidebar adminEmail={user.email || ''} />
      <div className="flex-1 p-5 sm:p-8 overflow-x-hidden">{children}</div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-6 py-14">
          <div className="h-96 rounded-2xl skeleton" />
        </div>
      }
    >
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
