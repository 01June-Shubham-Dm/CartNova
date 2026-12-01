'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ShoppingBag,
  Zap,
  Minus,
  Plus,
  Check,
  ShieldCheck,
  Truck,
  RotateCcw,
  Star,
} from 'lucide-react';
import type { Product } from '@/lib/types';
import { useCart } from '@/context/CartContext';
import {
  calculateDiscount,
  formatPrice,
  getEffectivePrice,
  PLACEHOLDER_IMAGE,
} from '@/lib/utils';
import SafeImage from '@/components/ui/SafeImage';
import SocialShare from '@/components/ui/SocialShare';

interface ProductDetailClientProps {
  product: Product;
  averageRating: number;
  reviewCount: number;
  productUrl: string;
}

export default function ProductDetailClient({
  product,
  averageRating,
  reviewCount,
  productUrl,
}: ProductDetailClientProps) {
  const { addItem } = useCart();
  const router = useRouter();

  const images =
    product.images && product.images.length > 0
      ? product.images
      : [
          {
            id: 'placeholder',
            product_id: product.id,
            url: PLACEHOLDER_IMAGE,
            sort_order: 0,
            is_primary: true,
          },
        ];

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const discountPct = calculateDiscount(Number(product.price), product.discount_price);
  const effectivePrice = getEffectivePrice(product);
  const savings = Number(product.price) - effectivePrice;
  const outOfStock = product.stock <= 0;

  const handleAddToCart = () => {
    if (outOfStock) return;
    addItem(product, quantity);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    addItem(product, quantity);
    router.push('/checkout');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-14">
      {/* Image Gallery */}
      <div className="space-y-4">
        <div className="relative aspect-square w-full overflow-hidden rounded-3xl border border-gray-200 bg-gray-50">
          <SafeImage
            key={images[selectedIndex]?.url}
            src={images[selectedIndex]?.url}
            alt={`${product.name} - view ${selectedIndex + 1}`}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
          {discountPct > 0 && (
            <span className="absolute top-4 left-4 rounded-full bg-sky-600 px-3.5 py-1 text-xs font-bold text-white shadow">
              Save {discountPct}%
            </span>
          )}
        </div>

        {images.length > 1 && (
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
            {images.map((img, idx) => (
              <button
                key={img.id || idx}
                type="button"
                onClick={() => setSelectedIndex(idx)}
                aria-label={`View image ${idx + 1} of ${product.name}`}
                className={`relative aspect-square overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                  selectedIndex === idx
                    ? 'border-gray-900 ring-2 ring-gray-900/20'
                    : 'border-gray-200 hover:border-gray-400'
                }`}
              >
                <SafeImage
                  src={img.url}
                  alt={`${product.name} thumbnail ${idx + 1}`}
                  fill
                  sizes="120px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Product Details */}
      <div className="flex flex-col">
        {product.category && (
          <Link
            href={`/categories/${product.category.slug}`}
            className="inline-flex w-fit items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gray-700 hover:bg-gray-200 transition-colors"
          >
            {product.category.name}
          </Link>
        )}

        <h1 className="mt-3 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-gray-900">
          {product.name}
        </h1>

        {/* Rating summary */}
        <div className="mt-3 flex items-center gap-3">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-4 w-4 ${
                  star <= Math.round(averageRating)
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-gray-300'
                }`}
              />
            ))}
          </div>
          <a
            href="#reviews"
            className="text-sm font-medium text-gray-600 hover:text-gray-900 underline underline-offset-2"
          >
            {reviewCount > 0
              ? `${averageRating.toFixed(1)} (${reviewCount} ${reviewCount === 1 ? 'review' : 'reviews'})`
              : 'Be the first to review'}
          </a>
        </div>

        {/* Price Block */}
        <div className="mt-6 flex flex-wrap items-baseline gap-3 pb-6 border-b border-gray-200">
          <span className="text-3xl font-bold text-gray-900">
            {formatPrice(effectivePrice)}
          </span>
          {discountPct > 0 && (
            <>
              <span className="text-lg text-gray-400 line-through">
                {formatPrice(Number(product.price))}
              </span>
              <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                Save {formatPrice(savings)} ({discountPct}% OFF)
              </span>
            </>
          )}
        </div>

        {/* Description */}
        <div className="mt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-900">
            Description
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-gray-600 leading-relaxed">
            {product.description || 'Crafted with attention to everyday performance and enduring style.'}
          </p>
        </div>

        {/* Stock Availability */}
        <div className="mt-6 flex items-center gap-2">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              outOfStock
                ? 'bg-red-500'
                : product.stock <= 10
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            }`}
          />
          <span className="text-sm font-medium text-gray-800">
            {outOfStock
              ? 'Currently Out of Stock'
              : product.stock <= 10
              ? `Low Stock — Only ${product.stock} left`
              : `In Stock (${product.stock} available)`}
          </span>
        </div>

        {/* Quantity Selector + Action Buttons */}
        <div className="mt-6 space-y-4">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-gray-700">Quantity:</span>
            <div className="inline-flex items-center rounded-full border border-gray-300 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={outOfStock || quantity <= 1}
                aria-label="Decrease quantity"
                className="p-2.5 text-gray-700 hover:text-gray-900 disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold text-gray-900">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                disabled={outOfStock || quantity >= product.stock}
                aria-label="Increase quantity"
                className="p-2.5 text-gray-700 hover:text-gray-900 disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAddToCart}
              className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition-all cursor-pointer ${
                outOfStock
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : added
                  ? 'bg-emerald-600 text-white'
                  : 'bg-gray-900 text-white hover:bg-gray-800 active:scale-[0.98]'
              }`}
            >
              {added ? (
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

            <button
              type="button"
              disabled={outOfStock}
              onClick={handleBuyNow}
              className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold transition-all cursor-pointer ${
                outOfStock
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-sky-600 text-white hover:bg-sky-700 active:scale-[0.98]'
              }`}
            >
              <Zap className="h-4 w-4" />
              <span>Buy Now</span>
            </button>
          </div>
        </div>

        {/* Highlights */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-2xl border border-gray-200 bg-gray-50 p-4">
          <div className="flex items-center gap-2.5">
            <Truck className="h-4 w-4 text-gray-900 shrink-0" />
            <span className="text-xs font-medium text-gray-700">Free Shipping ₹999+</span>
          </div>
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-gray-900 shrink-0" />
            <span className="text-xs font-medium text-gray-700">Quality Guaranteed</span>
          </div>
          <div className="flex items-center gap-2.5">
            <RotateCcw className="h-4 w-4 text-gray-900 shrink-0" />
            <span className="text-xs font-medium text-gray-700">7-Day Easy Returns</span>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-gray-200">
          <SocialShare url={productUrl} title={product.name} />
        </div>
      </div>
    </div>
  );
}
