'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { Category } from '@/lib/types';

interface ShopFiltersProps {
  categories: Category[];
  totalCount: number;
}

export default function ShopFilters({ categories, totalCount }: ShopFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentCategory = searchParams.get('category') || 'all';
  const currentSort = searchParams.get('sort') || 'newest';
  const currentDeals = searchParams.get('deals') === 'true';
  const currentMin = searchParams.get('minPrice') || '';
  const currentMax = searchParams.get('maxPrice') || '';

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [minPrice, setMinPrice] = useState(currentMin);
  const [maxPrice, setMaxPrice] = useState(currentMax);

  const updateParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === '' || value === 'all') {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });
    const query = params.toString();
    router.push(query ? `/shop?${query}` : '/shop');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ search: search.trim() || null });
  };

  const handlePriceApply = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({
      minPrice: minPrice.trim() || null,
      maxPrice: maxPrice.trim() || null,
    });
  };

  const handleClearAll = () => {
    setSearch('');
    setMinPrice('');
    setMaxPrice('');
    router.push('/shop');
  };

  const hasActiveFilters =
    currentCategory !== 'all' ||
    Boolean(searchParams.get('search')) ||
    currentDeals ||
    Boolean(currentMin) ||
    Boolean(currentMax) ||
    currentSort !== 'newest';

  return (
    <div className="space-y-5 rounded-2xl border border-gray-200 bg-gray-50/70 p-4 sm:p-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search products by name or keyword..."
            aria-label="Search shop catalog"
            className="w-full rounded-full border border-gray-200 bg-white pl-10 pr-24 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-900 focus:outline-none"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-[#021331] px-4 py-1.5 text-xs font-semibold text-white hover:bg-sky-600 transition-colors cursor-pointer"
          >
            Search
          </button>
        </form>

        {/* Sort & Deals */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => updateParams({ deals: currentDeals ? null : 'true' })}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              currentDeals
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-gray-200 bg-white text-gray-800 hover:border-gray-900'
            }`}
          >
            <span>Special Offers Only</span>
          </button>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-gray-500" />
            <label htmlFor="shop-sort" className="sr-only">
              Sort products
            </label>
            <select
              id="shop-sort"
              value={currentSort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              className="rounded-full border border-gray-200 bg-white px-4 py-2 text-xs sm:text-sm font-medium text-gray-900 focus:border-gray-900 focus:outline-none"
            >
              <option value="newest">Sort: Newest Arrivals</option>
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="discount">Biggest Discounts</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => updateParams({ category: 'all' })}
          className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            currentCategory === 'all'
              ? 'bg-gray-900 text-white'
              : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-900'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => updateParams({ category: cat.slug })}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              currentCategory === cat.slug
                ? 'bg-gray-900 text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:border-gray-900'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Price Filter + Count */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-gray-200/80">
        <form onSubmit={handlePriceApply} className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-gray-600">Price (₹):</span>
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min"
            aria-label="Minimum price"
            className="w-24 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-900 focus:border-gray-900 focus:outline-none"
          />
          <span className="text-gray-400">–</span>
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max"
            aria-label="Maximum price"
            className="w-24 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-900 focus:border-gray-900 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-full border border-gray-900 px-3.5 py-1.5 text-xs font-semibold text-gray-900 hover:bg-gray-900 hover:text-white transition-colors cursor-pointer"
          >
            Apply
          </button>
        </form>

        <div className="flex items-center gap-4">
          <p className="text-xs font-medium text-gray-600">
            Showing <span className="font-bold text-gray-900">{totalCount}</span>{' '}
            {totalCount === 1 ? 'product' : 'products'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Reset Filters
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
