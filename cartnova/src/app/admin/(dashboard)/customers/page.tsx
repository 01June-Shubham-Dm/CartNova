'use client';

import React, { useEffect, useState } from 'react';
import type { NewsletterSubscriber, Profile } from '@/lib/types';
import { formatDate, formatPrice } from '@/lib/utils';
import { adminFetch } from '@/lib/admin-fetch';

interface CustomerRow extends Profile {
  order_count: number;
  total_spent: number;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminFetch('/api/admin/customers')
      .then((res) => res.json())
      .then((data) => {
        setCustomers(data.customers || []);
        setSubscribers(data.subscribers || []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Customers &amp; Subscribers</h1>
        <p className="text-sm text-gray-500">
          View registered user profiles, order counts, and newsletter subscribers.
        </p>
      </div>

      {/* Registered Customers */}
      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
        <div className="px-5 py-4 border-b border-gray-200">
          <h2 className="text-base font-bold text-gray-900">
            Registered Accounts ({customers.length})
          </h2>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-600">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Orders</th>
              <th className="px-4 py-3">Total Spent</th>
              <th className="px-4 py-3">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  Loading customers...
                </td>
              </tr>
            ) : customers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No registered users yet.
                </td>
              </tr>
            ) : (
              customers.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {c.full_name || '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{c.email}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        c.role === 'admin'
                          ? 'bg-sky-100 text-sky-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {c.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{c.order_count}</td>
                  <td className="px-4 py-3 font-semibold text-gray-900">
                    {formatPrice(c.total_spent)}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {formatDate(c.created_at)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Newsletter Subscribers */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="text-base font-bold text-gray-900 mb-3">
          Newsletter Subscribers ({subscribers.length})
        </h2>
        {subscribers.length === 0 ? (
          <p className="text-sm text-gray-500">No newsletter subscribers yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {subscribers.map((sub) => (
              <span
                key={sub.id}
                className="rounded-full border border-gray-200 bg-gray-50 px-3.5 py-1.5 text-xs text-gray-700"
              >
                {sub.email}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
