'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Percent } from 'lucide-react';
import type { Product } from '@/lib/types';
import { calculateDiscount, formatPrice } from '@/lib/utils';
import { useCart } from '@/context/CartContext';
import { adminFetch } from '@/lib/admin-fetch';

export default function AdminDiscountsPage() {
  const { addToast } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPrice, setEditingPrice] = useState<Record<string, string>>({});

  const loadProducts = useCallback(async () => {
    try {
      const res = await adminFetch('/api/admin/products');
      const data = await res.json();
      const list = (data.products as Product[]) || [];
      setProducts(list);
      const map: Record<string, string> = {};
      list.forEach((p) => {
        map[p.id] = p.discount_price ? String(p.discount_price) : '';
      });
      setEditingPrice(map);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminFetch('/api/admin/products')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const list = (data.products as Product[]) || [];
        setProducts(list);
        const map: Record<string, string> = {};
        list.forEach((p) => {
          map[p.id] = p.discount_price ? String(p.discount_price) : '';
        });
        setEditingPrice(map);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateDiscount = async (product: Product, newVal: string) => {
    const parsed = newVal.trim() === '' ? null : Number(newVal);
    if (parsed !== null && (isNaN(parsed) || parsed <= 0 || parsed >= product.price)) {
      addToast('Discount price must be greater than 0 and less than regular price.', 'error');
      return;
    }

    const res = await adminFetch('/api/admin/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: product.id, discount_price: parsed }),
    });

    if (res.ok) {
      addToast(`Updated offer for ${product.name}.`, 'success');
      loadProducts();
    } else {
      addToast('Failed to update discount.', 'error');
    }
  };

  const toggleFlag = async (product: Product, field: 'is_trending' | 'is_bestseller' | 'is_featured') => {
    const res = await adminFetch('/api/admin/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: product.id, [field]: !product[field] }),
    });
    if (res.ok) {
      loadProducts();
      addToast('Updated promotional placement.', 'success');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Discounts &amp; Special Offers</h1>
        <p className="text-sm text-gray-500">
          Set promotional discount prices and control Trending, Best Seller, and Featured badges.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-600">
            <tr>
              <th className="px-4 py-3">Product</th>
              <th className="px-4 py-3">Regular Price</th>
              <th className="px-4 py-3">Discount Price (₹)</th>
              <th className="px-4 py-3">Off %</th>
              <th className="px-4 py-3">Placements</th>
              <th className="px-4 py-3 text-right">Apply</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                  Loading offers...
                </td>
              </tr>
            ) : (
              products.map((product) => {
                const discountPct = calculateDiscount(Number(product.price), product.discount_price);
                return (
                  <tr key={product.id}>
                    <td className="px-4 py-3 font-semibold text-gray-900">{product.name}</td>
                    <td className="px-4 py-3 text-gray-700">{formatPrice(Number(product.price))}</td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min="0"
                        value={editingPrice[product.id] ?? ''}
                        onChange={(e) =>
                          setEditingPrice({ ...editingPrice, [product.id]: e.target.value })
                        }
                        placeholder="No discount"
                        className="w-32 rounded-lg border border-gray-200 px-3 py-1.5 text-xs"
                      />
                    </td>
                    <td className="px-4 py-3">
                      {discountPct > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700">
                          <Percent className="h-3 w-3" /> {discountPct}%
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => toggleFlag(product, 'is_featured')}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
                            product.is_featured
                              ? 'bg-gray-900 text-white'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          Featured
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFlag(product, 'is_trending')}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
                            product.is_trending
                              ? 'bg-sky-600 text-white'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          Trending
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFlag(product, 'is_bestseller')}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer ${
                            product.is_bestseller
                              ? 'bg-emerald-600 text-white'
                              : 'bg-gray-100 text-gray-500'
                          }`}
                        >
                          Best Seller
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => updateDiscount(product, editingPrice[product.id] ?? '')}
                        className="rounded-full bg-[#021331] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-600 cursor-pointer"
                      >
                        Save Offer
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
