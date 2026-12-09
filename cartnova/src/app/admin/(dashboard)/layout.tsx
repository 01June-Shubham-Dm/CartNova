import React, { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { getIdleTimeoutMs } from '@/lib/owner-token-crypto';
import AdminSidebar from '@/components/admin/AdminSidebar';

export const metadata = {
  title: 'Admin Dashboard',
  robots: { index: false, follow: false },
};

async function AdminGate({ children }: { children: React.ReactNode }) {
  await connection();
  const auth = await requireAdmin();

  if (!auth.authorized) {
    redirect('/admin/login?redirect=/admin');
  }

  return (
    <div className="min-h-[calc(100vh-105px)] flex flex-col lg:flex-row bg-white">
      <AdminSidebar
        adminEmail={auth.user.email}
        idleTimeoutMinutes={Math.floor(getIdleTimeoutMs() / 60000)}
      />
      <div className="flex-1 p-5 sm:p-8 overflow-x-hidden">{children}</div>
    </div>
  );
}

export default function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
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
