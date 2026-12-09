'use client';

import React, { useEffect, useState, useCallback } from 'react';
import type { Order, OrderStatus, PaymentStatus } from '@/lib/types';
import { formatDate, formatPrice } from '@/lib/utils';
import { useCart } from '@/context/CartContext';
import { adminFetch } from '@/lib/admin-fetch';

const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

const PAYMENT_STATUSES: PaymentStatus[] = ['pending', 'paid', 'failed'];

export default function AdminOrdersPage() {
  const { addToast } = useCart();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    try {
      const res = await adminFetch('/api/admin/orders');
      const data = await res.json();
      setOrders(data.orders || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminFetch('/api/admin/orders')
      .then((res) => res.json())
      .then((data) => {
        if (active) setOrders(data.orders || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateOrder = async (
    id: string,
    payload: { status?: OrderStatus; payment_status?: PaymentStatus }
  ) => {
    const res = await adminFetch('/api/admin/orders', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...payload }),
    });
    if (res.ok) {
      addToast('Order updated.', 'success');
      loadOrders();
    } else {
      addToast('Failed to update order.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Orders Management</h1>
        <p className="text-sm text-gray-500">
          Review customer orders, shipping details, payment status, and update fulfillment stages.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 p-12 text-center text-sm text-gray-500">
          No customer orders yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-100 pb-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-sm font-bold text-gray-900">
                      {order.order_number}
                    </span>
                    <span className="text-xs text-gray-400">
                      {formatDate(order.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-gray-700">
                    <span className="font-semibold">{order.customer_name}</span> • {order.email} •{' '}
                    {order.phone}
                  </p>
                  <p className="text-xs text-gray-500">
                    {order.address}, {order.city} — {order.postal_code}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold uppercase text-gray-400 mb-0.5">
                      Order Status
                    </label>
                    <select
                      value={order.status}
                      onChange={(e) =>
                        updateOrder(order.id, { status: e.target.value as OrderStatus })
                      }
                      className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold capitalize"
                    >
                      {ORDER_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold uppercase text-gray-400 mb-0.5">
                      Payment ({order.payment_method.toUpperCase()})
                    </label>
                    <select
                      value={order.payment_status}
                      onChange={(e) =>
                        updateOrder(order.id, {
                          payment_status: e.target.value as PaymentStatus,
                        })
                      }
                      className="rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold capitalize"
                    >
                      {PAYMENT_STATUSES.map((ps) => (
                        <option key={ps} value={ps}>
                          {ps}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="text-right pl-2">
                    <p className="text-[10px] font-semibold uppercase text-gray-400">Total</p>
                    <p className="text-base font-bold text-gray-900">
                      {formatPrice(Number(order.total))}
                    </p>
                  </div>
                </div>
              </div>

              {order.items && order.items.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-gray-50 px-3 py-2 text-xs flex justify-between"
                    >
                      <span className="font-medium text-gray-800 truncate pr-2">
                        {item.product_name} × {item.quantity}
                      </span>
                      <span className="font-semibold text-gray-900">
                        {formatPrice(Number(item.price) * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
