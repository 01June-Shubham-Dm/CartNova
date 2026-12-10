import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckCircle2, PackageCheck, ArrowRight } from 'lucide-react';
import { getDemoStore } from '@/lib/demo-store';
import { createServiceSupabaseClient } from '@/lib/supabase/server';
import { formatDate, formatPrice } from '@/lib/utils';
import type { Order } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Order Confirmation',
  robots: { index: false, follow: false },
};

async function ConfirmationContent({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order: orderNumber } = await searchParams;

  let order: Order | null = null;
  if (orderNumber) {
    const supabase = createServiceSupabaseClient();
    if (supabase) {
      const { data } = await supabase
        .from('orders')
        .select('*, items:order_items(*)')
        .eq('order_number', orderNumber)
        .maybeSingle();
      order = (data as Order | null) ?? null;
    } else {
      order = getDemoStore().orders.find((o) => o.order_number === orderNumber) ?? null;
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
      <div className="rounded-3xl border border-gray-200 bg-white p-8 sm:p-10 shadow-sm">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="h-8 w-8" />
        </div>

        <h1 className="mt-5 text-2xl sm:text-3xl font-bold text-gray-900">
          Thank you for your order!
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          {orderNumber ? (
            <>
              Order reference:{' '}
              <span className="font-mono font-bold text-gray-900">{orderNumber}</span>
            </>
          ) : (
            'Your order has been received and is being prepared.'
          )}
        </p>

        {order && (
          <div className="mt-8 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-gray-200 bg-gray-50 p-5 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Shipping To
                </p>
                <p className="mt-1 font-semibold text-gray-900">{order.customer_name}</p>
                <p className="text-gray-600">{order.address}</p>
                <p className="text-gray-600">
                  {order.city} — {order.postal_code}
                </p>
                <p className="text-gray-600">{order.phone}</p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Payment &amp; Status
                </p>
                <p className="mt-1 text-gray-900">
                  Method:{' '}
                  <span className="font-semibold uppercase">
                    {order.payment_method === 'cod' ? 'Cash on Delivery' : 'Razorpay'}
                  </span>
                </p>
                <p className="text-gray-900">
                  Payment:{' '}
                  <span className="font-semibold capitalize">{order.payment_status}</span>
                </p>
                <p className="text-gray-900">
                  Order Status:{' '}
                  <span className="font-semibold capitalize">{order.status}</span>
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Placed on {formatDate(order.created_at)}
                </p>
              </div>
            </div>

            {order.items && order.items.length > 0 && (
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-gray-900 mb-3">
                  Items Ordered
                </h2>
                <div className="divide-y divide-gray-200 rounded-2xl border border-gray-200">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between px-4 py-3 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <PackageCheck className="h-4 w-4 text-gray-400" />
                        <span className="font-medium text-gray-900">{item.product_name}</span>
                        <span className="text-xs text-gray-500">× {item.quantity}</span>
                      </div>
                      <span className="font-semibold text-gray-900">
                        {formatPrice(Number(item.price) * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="border-t border-gray-200 pt-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>{formatPrice(Number(order.subtotal))}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Shipping</span>
                <span>
                  {Number(order.shipping) === 0 ? 'FREE' : formatPrice(Number(order.shipping))}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-gray-900 pt-2">
                <span>Total</span>
                <span>{formatPrice(Number(order.total))}</span>
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 rounded-full bg-[#021331] px-6 py-3 text-sm font-semibold text-white hover:bg-sky-600 transition-colors"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-gray-300 px-6 py-3 text-sm font-semibold text-gray-900 hover:border-gray-900 transition-colors"
          >
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ConfirmationPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-20">
          <div className="h-64 rounded-3xl skeleton" />
        </div>
      }
    >
      <ConfirmationContent searchParams={searchParams} />
    </Suspense>
  );
}
