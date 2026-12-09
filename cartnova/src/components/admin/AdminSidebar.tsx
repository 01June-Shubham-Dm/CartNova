'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import BrandWordmark from '@/components/ui/BrandWordmark';
import { adminFetch } from '@/lib/admin-fetch';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingCart,
  Percent,
  FileText,
  Mail,
  Users,
  ShieldCheck,
  ArrowLeft,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

const ADMIN_NAV = [
  { label: 'Overview', href: '/admin', icon: LayoutDashboard },
  { label: 'Products & Inventory', href: '/admin/products', icon: Package },
  { label: 'Categories', href: '/admin/categories', icon: FolderTree },
  { label: 'Orders', href: '/admin/orders', icon: ShoppingCart },
  { label: 'Discounts & Offers', href: '/admin/discounts', icon: Percent },
  { label: 'Blog Posts', href: '/admin/blog', icon: FileText },
  { label: 'Contact Messages', href: '/admin/contacts', icon: Mail },
  { label: 'Customers', href: '/admin/customers', icon: Users },
  { label: 'Security & Logs', href: '/admin/security', icon: ShieldCheck },
];

export default function AdminSidebar({
  adminEmail,
  idleTimeoutMinutes = 15,
}: {
  adminEmail: string;
  idleTimeoutMinutes?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleLogout = useCallback(async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await adminFetch('/api/admin/auth/logout', { method: 'POST' });
    } catch {
      // Redirect even if network hiccups; server cookie expires on idle
    } finally {
      router.push('/admin/login?loggedOut=1');
      router.refresh();
    }
  }, [loggingOut, router]);

  useEffect(() => {
    const idleMs = Math.max(1, idleTimeoutMinutes) * 60 * 1000;
    const resetTimer = () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        router.push('/admin/login?reason=expired');
        router.refresh();
      }, idleMs + 2000);
    };

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'] as const;
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [idleTimeoutMinutes, router]);

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-3 py-2 mb-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <Image
              src="/logo.png"
              alt="CartNova Logo"
              width={36}
              height={36}
              className="h-9 w-9 rounded-full object-cover border border-gray-200 shrink-0"
            />
            <div className="min-w-0">
              <BrandWordmark variant="light" suffix="Admin" className="text-sm leading-none" />
              <p className="text-xs text-gray-500 truncate max-w-[140px] mt-1">{adminEmail}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1 text-gray-500 hover:text-gray-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#021331] text-white'
                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-gray-200 space-y-1.5">
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
          <span>{loggingOut ? 'Signing Out...' : 'Sign Out Safely'}</span>
        </button>
        <Link
          href="/"
          className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-100 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Storefront</span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Header Bar */}
      <div className="lg:hidden flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3">
        <BrandWordmark variant="light" suffix="Admin" className="text-sm leading-none" />
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700"
        >
          <Menu className="h-4 w-4" />
          <span>Menu</span>
        </button>
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-gray-200 bg-gray-50/70 min-h-[calc(100vh-105px)]">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-72 max-w-full bg-white h-full shadow-2xl z-10">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
