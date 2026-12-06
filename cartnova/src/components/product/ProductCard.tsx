'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShoppingBag, Check, Eye } from 'lucide-react';
import type { Product } from '@/lib/types';
import { useCart } from '@/context/CartContext';
import {
  calculateDiscount,
  formatPrice,
  getEffectivePrice,
  getPrimaryImage,
} from '@/lib/utils';
import SafeImage from '@/components/ui/SafeImage';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const primaryImage = getPrimaryImage(product);
  const discountPct = calculateDiscount(Number(product.price), product.discount_price);
  const effectivePrice = getEffectivePrice(product);
  const outOfStock = product.stock <= 0;

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    addItem(product, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article className="product-card group relative flex flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-white">
      <Link
        href={`/shop/${product.slug}`}
        className="relative aspect-square w-full overflow-hidden bg-gray-50"
      >
        <SafeImage
          src={primaryImage}
          alt={product.category?.name ? `${product.name} — ${product.category.name} at CartNova` : `${product.name} at CartNova`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="product-image object-cover"
        />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {discountPct > 0 && (
            <span className="inline-flex items-center rounded-full bg-sky-600 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white shadow-sm">
              -{discountPct}%
            </span>
          )}
          {product.is_featured && discountPct === 0 && (
            <span className="inline-flex items-center rounded-full bg-[#021331] px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white shadow-sm">
              Featured
            </span>
          )}
          {outOfStock && (
            <span className="inline-flex items-center rounded-full bg-gray-800/90 px-2.5 py-0.5 text-[11px] font-semibold text-white">
              Sold Out
            </span>
          )}
        </div>

        {/* Quick View Hover Pill */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center opacity-0 translate-y-2 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 backdrop-blur px-3.5 py-1.5 text-xs font-medium text-gray-900 shadow-md">
            <Eye className="h-3.5 w-3.5" />
            Quick View
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        {product.category && (
          <Link
            href={`/categories/${product.category.slug}`}
            className="text-[11px] font-medium uppercase tracking-wider text-gray-500 hover:text-sky-600 transition-colors"
          >
            {product.category.name}
          </Link>
        )}

        <Link href={`/shop/${product.slug}`} className="mt-1">
          <h3 className="text-sm sm:text-base font-semibold text-gray-900 line-clamp-2 leading-snug group-hover:text-sky-600 transition-colors">
            {product.name}
          </h3>
        </Link>

        <div className="mt-auto pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-base sm:text-lg font-bold text-gray-900">
              {formatPrice(effectivePrice)}
            </span>
            {discountPct > 0 && (
              <span className="text-xs sm:text-sm text-gray-400 line-through">
                {formatPrice(Number(product.price))}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAdd}
            className={`mt-3 w-full inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
              outOfStock
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : justAdded
                ? 'bg-emerald-600 text-white'
                : 'bg-[#021331] text-white hover:bg-sky-600 active:scale-[0.98]'
            }`}
          >
            {outOfStock ? (
              <span>Out of Stock</span>
            ) : justAdded ? (
              <>
                <Check className="h-4 w-4" />
                <span>Added to Cart</span>
              </>
            ) : (
              <>
                <ShoppingBag className="h-4 w-4" />
                <span>Add to Cart</span>
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
