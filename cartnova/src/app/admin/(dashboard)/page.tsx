import React, { Suspense } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import {
  Package,
  ShoppingCart,
  Users,
  Mail,
  AlertTriangle,
  IndianRupee,
  ArrowRight,
} from 'lucide-react';
import { getDemoStore } from '@/lib/demo-store';
import { createServiceSupabaseClient } from '@/lib/supabase/server';
import { formatDate, formatPrice } from '@/lib/utils';
import { requireAdmin } from '@/lib/auth';
import type { Order, Product } from '@/lib/types';

async function AdminOverviewContent() {
  await connection();
  const auth = await requireAdmin();
  if (!auth.authorized) {
    return null;
  }
  const supabase = createServiceSupabaseClient();

  let allOrders: Order[] = [];
  let allProducts: Partial<Product>[] = [];
  let customerCount: number | null = 0;
  let unreadContacts: number | null = 0;

  if (!supabase) {
    const demo = getDemoStore();
    allProducts = [...demo.products].sort((a, b) => a.stock - b.stock);
    allOrders = [...demo.orders].sort((a, b) => b.created_at.localeCompare(a.created_at));
    customerCount = demo.customers.length;
    unreadContacts = demo.contacts.filter((c) => !c.is_read).length;
  } else {
    const [
      { data: products },
      { data: orders },
      { count: cCount },
      { count: uCount },
    ] = await Promise.all([
      supabase.from('products').select('id, name, stock, price, is_active').order('stock', { ascending: true }),
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase
        .from('contact_messages')
        .select('*', { count: 'exact', head: true })
        .eq('is_read', false),
    ]);
    allOrders = (orders as Order[]) || [];
    allProducts = (products as Partial<Product>[]) || [];
    customerCount = cCount;
    unreadContacts = uCount;
  }
  const totalRevenue = allOrders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + Number(o.total || 0), 0);
  const lowStock = allProducts.filter((p) => (p.stock ?? 0) <= 15);
  const recentOrders = allOrders.slice(0, 5);

  const stats = [
    {
      label: 'Total Revenue',
      value: formatPrice(totalRevenue),
      icon: IndianRupee,
      href: '/admin/orders',
    },
    {
      label: 'Total Orders',
      value: allOrders.length.toString(),
      icon: ShoppingCart,
      href: '/admin/orders',
    },
    {
      label: 'Active Products',
      value: allProducts.filter((p) => p.is_active).length.toString(),
      icon: Package,
      href: '/admin/products',
    },
    {
      label: 'Registered Customers',
      value: (customerCount ?? 0).toString(),
      icon: Users,
      href: '/admin/customers',
    },
    {
      label: 'Unread Inquiries',
      value: (unreadContacts ?? 0).toString(),
      icon: Mail,
      href: '/admin/contacts',
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Store Overview</h1>
        <p className="mt-1 text-sm text-gray-500">
          Monitor orders, inventory levels, customers, and incoming inquiries.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="rounded-2xl border border-gray-200 bg-white p-5 hover:border-gray-900 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500">{stat.label}</span>
                <Icon className="h-4 w-4 text-gray-400" />
              </div>
              <p className="mt-3 text-2xl font-bold text-gray-900">{stat.value}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Recent Orders */}
        <div className="xl:col-span-7 rounded-2xl border border-gray-200 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-gray-900">Recent Orders</h2>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:underline"
            >
              Manage Orders <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">No orders placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 text-xs text-gray-500">
                    <th className="pb-2.5 font-semibold">Order</th>
                    <th className="pb-2.5 font-semibold">Customer</th>
                    <th className="pb-2.5 font-semibold">Status</th>
                    <th className="pb-2.5 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td className="py-3 font-mono text-xs font-semibold text-gray-900">
                        {order.order_number}
                        <div className="font-sans font-normal text-[11px] text-gray-400">
                          {formatDate(order.created_at)}
                        </div>
                      </td>
                      <td className="py-3 text-gray-700">{order.customer_name}</td>
                      <td className="py-3">
                        <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-gray-800">
                          {order.status}
                        </span>
                      </td>
                      <td className="py-3 text-right font-semibold text-gray-900">
                        {formatPrice(Number(order.total))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low Stock Alert */}
        <div className="xl:col-span-5 rounded-2xl border border-gray-200 bg-white p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <h2 className="text-lg font-bold text-gray-900">Low Stock Watch</h2>
            </div>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-sky-600 hover:underline"
            >
              Inventory →
            </Link>
          </div>

          {lowStock.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">
              All products are well stocked.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {lowStock.slice(0, 6).map((item) => (
                <li key={item.id} className="py-2.5 flex items-center justify-between text-sm">
                  <span className="font-medium text-gray-800 truncate pr-4">{item.name}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      (item.stock ?? 0) === 0
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {item.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="h-80 rounded-2xl skeleton" />}>
      <AdminOverviewContent />
    </Suspense>
  );
}
