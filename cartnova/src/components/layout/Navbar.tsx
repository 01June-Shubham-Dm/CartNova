'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Search,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  User,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { createBrowserSupabaseClient } from '@/lib/supabase/client';
import BrandWordmark from '@/components/ui/BrandWordmark';
import { BUSINESS_INFO } from '@/lib/utils';

const CATEGORY_LINKS = [
  { name: "Men's Fashion", slug: 'mens-fashion' },
  { name: "Women's Fashion", slug: 'womens-fashion' },
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Beauty & Personal Care', slug: 'beauty-personal-care' },
  { name: 'Home & Living', slug: 'home-living' },
  { name: 'Shoes & Footwear', slug: 'shoes-footwear' },
  { name: 'Accessories', slug: 'accessories' },
  { name: 'Kids Collection', slug: 'kids-collection' },
];

export default function Navbar() {
  const { itemCount, isHydrated } = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuPath, setMobileMenuPath] = useState<string | null>(null);
  const [categoriesPath, setCategoriesPath] = useState<string | null>(null);
  const [accountPath, setAccountPath] = useState<string | null>(null);
  const mobileMenuOpen = mobileMenuPath === pathname;
  const categoriesOpen = categoriesPath === pathname;
  const accountMenuOpen = accountPath === pathname;
  const setMobileMenuOpen = (open: boolean) => setMobileMenuPath(open ? pathname : null);
  const setCategoriesOpen = (open: boolean) => setCategoriesPath(open ? pathname : null);
  const setAccountMenuOpen = (open: boolean) => setAccountPath(open ? pathname : null);

  const [searchQuery, setSearchQuery] = useState('');
  const [userInfo, setUserInfo] = useState<{
    email: string;
    role: string;
  } | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    if (!supabase) return;

    let active = true;
    const loadUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!active || !user) {
        if (active) setUserInfo(null);
        return;
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      if (active) {
        setUserInfo({
          email: user.email || '',
          role: profile?.role || 'customer',
        });
      }
    };

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadUser();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setCategoriesPath(null);
      }
      if (accountRef.current && !accountRef.current.contains(event.target as Node)) {
        setAccountPath(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (trimmed) {
      router.push(`/shop?search=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/shop');
    }
    setMobileMenuOpen(false);
  };

  const handleSignOut = async () => {
    const supabase = createBrowserSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUserInfo(null);
    setAccountMenuOpen(false);
    router.refresh();
  };

  const navLinkClass = (href: string) => {
    const isActive = href === '/' ? pathname === '/' : pathname.startsWith(href);
    return `text-sm font-medium transition-colors whitespace-nowrap ${
      isActive ? 'text-sky-600' : 'text-gray-700 hover:text-gray-900'
    }`;
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-gray-200">
      {/* Announcement Strip */}
      <div className="bg-[#021331] text-white text-xs py-2 px-4 tracking-wide">
        <div className="mx-auto max-w-7xl flex items-center justify-between gap-3">
          <div className="hidden lg:flex items-center gap-3 text-gray-300">
            <a
              href={`tel:${BUSINESS_INFO.phone.replace(/\s+/g, '')}`}
              className="hover:text-white transition-colors"
            >
              {BUSINESS_INFO.phone}
            </a>
            <span className="text-gray-600">•</span>
            <a
              href={`mailto:${BUSINESS_INFO.email}`}
              className="hover:text-white transition-colors"
            >
              {BUSINESS_INFO.email}
            </a>
          </div>

          <div className="flex-1 text-center lg:flex-initial">
            <span>Free express shipping on orders over ₹999</span>
            <span className="mx-2 text-gray-500">•</span>
            <Link href="/shop?deals=true" className="underline underline-offset-2 hover:text-sky-400">
              Shop Special Offers
            </Link>
          </div>
        </div>
      </div>

      {/* Main Nav */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Mobile menu toggle + Logo */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              className="lg:hidden inline-flex items-center justify-center rounded-lg p-2 text-gray-700 hover:bg-gray-100"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>

            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <Image
                src="/logo.png"
                alt="CartNova Logo"
                width={44}
                height={44}
                priority
                className="h-11 w-11 rounded-full object-cover border border-gray-200 shadow-sm shrink-0"
              />
              <div className="flex flex-col">
                <BrandWordmark variant="light" className="text-lg leading-none" />
                <span className="hidden sm:block text-[10px] tracking-[0.2em] uppercase text-slate-500 mt-1">
                  Modern Store
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6">
            <Link href="/" className={navLinkClass('/')}>
              Home
            </Link>
            <Link href="/shop" className={navLinkClass('/shop')}>
              Shop
            </Link>

            {/* Categories Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setCategoriesOpen(!categoriesOpen)}
                aria-expanded={categoriesOpen}
                className={`inline-flex items-center gap-1 text-sm font-medium transition-colors cursor-pointer ${
                  pathname.startsWith('/categories')
                    ? 'text-sky-600'
                    : 'text-gray-700 hover:text-gray-900'
                }`}
              >
                <span>Categories</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform duration-200 ${
                    categoriesOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {categoriesOpen && (
                <div className="absolute left-0 top-full mt-3 w-72 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl shadow-gray-900/10 z-50">
                  <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    All Categories
                  </div>
                  <div className="grid grid-cols-1 gap-0.5">
                    {CATEGORY_LINKS.map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/categories/${cat.slug}`}
                        className="flex items-center justify-between rounded-xl px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                      >
                        <span>{cat.name}</span>
                        <span className="text-xs text-gray-400">→</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link href="/blog" className={navLinkClass('/blog')}>
              Blog
            </Link>
            <Link href="/about" className={navLinkClass('/about')}>
              About
            </Link>
            <Link href="/contact" className={navLinkClass('/contact')}>
              Contact
            </Link>
          </nav>

          {/* Search + Actions */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <form onSubmit={handleSearch} className="hidden md:flex relative w-56 xl:w-72">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="w-full rounded-full border border-gray-200 bg-gray-50 pl-10 pr-4 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-900 focus:bg-white focus:outline-none transition-colors"
              />
            </form>

            {/* User / Auth Menu */}
            {userInfo ? (
              <div className="relative" ref={accountRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                  aria-label="Account menu"
                  className="inline-flex items-center gap-2 rounded-full border border-gray-200 px-3 py-2 text-sm font-medium text-gray-800 hover:border-gray-900 transition-colors cursor-pointer"
                >
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline max-w-[100px] truncate">
                    {userInfo.email.split('@')[0]}
                  </span>
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl border border-gray-200 bg-white p-2 shadow-xl z-50">
                    <div className="px-3 py-2 border-b border-gray-100 mb-1">
                      <p className="text-xs font-medium text-gray-900 truncate">{userInfo.email}</p>
                      <p className="text-[11px] uppercase tracking-wider text-gray-400">
                        {userInfo.role}
                      </p>
                    </div>
                    {userInfo.role === 'admin' && (
                      <Link
                        href="/admin"
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50"
                      >
                        <ShieldCheck className="h-4 w-4 text-sky-600" />
                        <span>Admin Dashboard</span>
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-gray-700 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/auth/login"
                className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-800 hover:border-gray-900 transition-colors"
              >
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">Sign In</span>
              </Link>
            )}

            {/* Cart Button */}
            <Link
              href="/cart"
              aria-label={`Shopping cart with ${isHydrated ? itemCount : 0} items`}
              className="relative inline-flex items-center gap-2 rounded-full bg-[#021331] px-4 py-2 text-sm font-semibold text-white hover:bg-sky-600 transition-colors"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white text-gray-900 px-1.5 text-xs font-bold">
                {isHydrated ? itemCount : 0}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-gray-200 bg-white px-4 py-5 space-y-4">
          <form onSubmit={handleSearch} className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search CartNova..."
              aria-label="Search products"
              className="w-full rounded-full border border-gray-200 bg-gray-50 pl-10 pr-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:bg-white focus:outline-none"
            />
          </form>

          <nav className="flex flex-col space-y-1">
            <Link
              href="/"
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-50"
            >
              Home
            </Link>
            <Link
              href="/shop"
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-50"
            >
              Shop All
            </Link>
            <Link
              href="/blog"
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-50"
            >
              Blog
            </Link>
            <Link
              href="/about"
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-50"
            >
              About Us
            </Link>
            <Link
              href="/contact"
              className="rounded-xl px-3 py-2.5 text-sm font-medium text-gray-900 hover:bg-gray-50"
            >
              Contact Us
            </Link>
            {userInfo?.role === 'admin' && (
              <Link
                href="/admin"
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-sky-600 hover:bg-sky-50"
              >
                Admin Dashboard
              </Link>
            )}
          </nav>

          <div className="pt-2 border-t border-gray-100">
            <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
              Categories
            </p>
            <div className="grid grid-cols-2 gap-1">
              {CATEGORY_LINKS.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/categories/${cat.slug}`}
                  className="rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-gray-100 px-3 text-xs text-gray-600 space-y-0.5">
            <a href={`tel:${BUSINESS_INFO.phone.replace(/\s+/g, '')}`} className="block hover:text-gray-900">
              {BUSINESS_INFO.phone}
            </a>
            <a href={`mailto:${BUSINESS_INFO.email}`} className="block hover:text-gray-900">
              {BUSINESS_INFO.email}
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
