'use client';

import React from 'react';
import Link from 'next/link';
import {
  Trash2,
  Minus,
  Plus,
  ShoppingBag,
  ArrowRight,
  Truck,
  Tag,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import {
  formatPrice,
  FREE_SHIPPING_THRESHOLD,
  getEffectivePrice,
  getPrimaryImage,
} from '@/lib/utils';
import SafeImage from '@/components/ui/SafeImage';

export default function CartPage() {
  const {
    items,
    isHydrated,
    removeItem,
    updateQuantity,
    clearCart,
    itemCount,
    originalSubtotal,
    subtotal,
    discount,
    shipping,
    total,
  } = useCart();

  if (!isHydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14">
        <div className="h-8 w-48 rounded skeleton mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            <div className="h-32 rounded-2xl skeleton" />
            <div className="h-32 rounded-2xl skeleton" />
          </div>
          <div className="lg:col-span-4 h-72 rounded-2xl skeleton" />
        </div>
      </div>
    );
  }

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-600">
            Your Bag
          </p>
          <h1 className="mt-1 text-3xl sm:text-4xl font-bold tracking-tight text-gray-900">
            Shopping Cart ({itemCount})
          </h1>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-gray-500 hover:text-red-600 transition-colors cursor-pointer"
          >
            Clear Cart
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-gray-300 bg-gray-50/50 py-20 px-6 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#021331] text-white">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <h2 className="mt-5 text-xl font-bold text-gray-900">Your cart is empty</h2>
          <p className="mt-2 max-w-md mx-auto text-sm text-gray-600">
            Looks like you haven&apos;t added anything to your cart yet. Explore our latest
            arrivals and special offers.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#021331] px-7 py-3.5 text-sm font-semibold text-white hover:bg-sky-600 transition-colors"
          >
            <span>Start Shopping</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {/* Free shipping banner */}
            <div className="rounded-2xl border border-gray-200 bg-gray-50 px-5 py-3.5 flex items-center gap-3">
              <Truck className="h-5 w-5 text-gray-900 shrink-0" />
              <p className="text-xs sm:text-sm text-gray-700">
                {remainingForFreeShipping === 0 ? (
                  <span className="font-semibold text-emerald-700">
                    Congratulations! Your order qualifies for FREE standard shipping.
                  </span>
                ) : (
                  <>
                    Add{' '}
                    <span className="font-bold text-gray-900">
                      {formatPrice(remainingForFreeShipping)}
                    </span>{' '}
                    more to unlock FREE shipping.
                  </>
                )}
              </p>
            </div>

            {items.map(({ product, quantity }) => {
              const effectivePrice = getEffectivePrice(product);
              const hasDiscount = effectivePrice < Number(product.price);
              const lineTotal = effectivePrice * quantity;

              return (
                <div
                  key={product.id}
                  className="flex flex-col sm:flex-row gap-4 sm:gap-6 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5"
                >
                  <Link
                    href={`/shop/${product.slug}`}
                    className="relative h-28 w-28 shrink-0 overflow-hidden rounded-xl border border-gray-100 bg-gray-50"
                  >
                    <SafeImage
                      src={getPrimaryImage(product)}
                      alt={product.name}
                      fill
                      sizes="112px"
                      className="object-cover"
                    />
                  </Link>

                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        {product.category && (
                          <p className="text-[11px] font-medium uppercase tracking-wider text-gray-400">
                            {product.category.name}
                          </p>
                        )}
                        <Link
                          href={`/shop/${product.slug}`}
                          className="text-base font-semibold text-gray-900 hover:text-sky-600 transition-colors"
                        >
                          {product.name}
                        </Link>
                        <div className="mt-1 flex items-center gap-2">
                          <span className="text-sm font-bold text-gray-900">
                            {formatPrice(effectivePrice)}
                          </span>
                          {hasDiscount && (
                            <span className="text-xs text-gray-400 line-through">
                              {formatPrice(Number(product.price))}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(product.id)}
                        aria-label={`Remove ${product.name} from cart`}
                        className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-4">
                      <div className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, quantity - 1)}
                          aria-label="Decrease quantity"
                          className="p-2 text-gray-600 hover:text-gray-900 cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-xs font-bold text-gray-900">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, quantity + 1)}
                          disabled={quantity >= product.stock}
                          aria-label="Increase quantity"
                          className="p-2 text-gray-600 hover:text-gray-900 disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="text-base font-bold text-gray-900">
                        {formatPrice(lineTotal)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order Summary */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-2xl border border-gray-200 bg-gray-50 p-6">
              <h2 className="text-lg font-bold text-gray-900">Order Summary</h2>

              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between text-gray-600">
                  <dt>Original Price</dt>
                  <dd className="font-medium text-gray-900">{formatPrice(originalSubtotal)}</dd>
                </div>

                {discount > 0 && (
                  <div className="flex items-center justify-between text-emerald-700">
                    <dt className="inline-flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5" />
                      Discount Savings
                    </dt>
                    <dd className="font-semibold">-{formatPrice(discount)}</dd>
                  </div>
                )}

                <div className="flex items-center justify-between text-gray-600">
                  <dt>Subtotal</dt>
                  <dd className="font-semibold text-gray-900">{formatPrice(subtotal)}</dd>
                </div>

                <div className="flex items-center justify-between text-gray-600">
                  <dt>Shipping</dt>
                  <dd className="font-medium text-gray-900">
                    {shipping === 0 ? (
                      <span className="text-emerald-700 font-semibold">FREE</span>
                    ) : (
                      formatPrice(shipping)
                    )}
                  </dd>
                </div>

                <div className="border-t border-gray-200 pt-3 flex items-center justify-between text-base font-bold text-gray-900">
                  <dt>Total</dt>
                  <dd>{formatPrice(total)}</dd>
                </div>
              </dl>

              <Link
                href="/checkout"
                className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#021331] px-6 py-3.5 text-sm font-semibold text-white hover:bg-sky-600 transition-colors"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </Link>

              <Link
                href="/shop"
                className="mt-3 block text-center text-xs font-medium text-gray-600 hover:text-gray-900"
              >
                Continue Shopping →
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
