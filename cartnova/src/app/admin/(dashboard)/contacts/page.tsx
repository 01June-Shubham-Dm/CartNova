'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Check, Trash2, MailOpen } from 'lucide-react';
import type { ContactMessage } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { useCart } from '@/context/CartContext';
import { adminFetch } from '@/lib/admin-fetch';

export default function AdminContactsPage() {
  const { addToast } = useCart();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMessages = useCallback(async () => {
    try {
      const res = await adminFetch('/api/admin/contacts');
      const data = await res.json();
      setMessages(data.messages || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminFetch('/api/admin/contacts')
      .then((res) => res.json())
      .then((data) => {
        if (active) setMessages(data.messages || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleRead = async (msg: ContactMessage) => {
    const res = await adminFetch('/api/admin/contacts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: msg.id, is_read: !msg.is_read }),
    });
    if (res.ok) {
      loadMessages();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this contact message?')) return;
    const res = await adminFetch(`/api/admin/contacts?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      addToast('Message deleted.', 'info');
      loadMessages();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Contact Submissions</h1>
        <p className="text-sm text-gray-500">
          Review inquiries submitted through the CartNova Contact Us page.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Loading messages...</p>
      ) : messages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 p-12 text-center text-sm text-gray-500">
          No contact form submissions yet.
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-2xl border p-5 transition-colors ${
                msg.is_read ? 'border-gray-200 bg-white' : 'border-sky-200 bg-sky-50/40'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-gray-900">{msg.name}</span>
                    {!msg.is_read && (
                      <span className="rounded-full bg-sky-600 px-2 py-0.5 text-[10px] font-bold text-white">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {msg.email} {msg.phone && `• ${msg.phone}`} • {formatDate(msg.created_at)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleRead(msg)}
                    className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:border-gray-900 cursor-pointer"
                  >
                    {msg.is_read ? (
                      <>
                        <MailOpen className="h-3.5 w-3.5" /> Mark Unread
                      </>
                    ) : (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" /> Mark Read
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(msg.id)}
                    className="rounded-full border border-gray-200 bg-white p-1.5 text-gray-500 hover:text-red-600 cursor-pointer"
                    aria-label="Delete message"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="mt-3 text-sm text-gray-700 whitespace-pre-wrap">{msg.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
