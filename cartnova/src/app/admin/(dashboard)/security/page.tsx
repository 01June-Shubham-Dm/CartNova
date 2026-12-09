'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, RefreshCw, KeyRound, Clock } from 'lucide-react';
import { adminFetch } from '@/lib/admin-fetch';
import { formatDate } from '@/lib/utils';

interface AuditRow {
  id: string;
  event_type: string;
  actor_email: string;
  ip_address: string;
  user_agent: string;
  status: 'success' | 'failure' | 'blocked';
  detail: string;
  created_at: string;
}

interface SecuritySummary {
  ownerEmail: string;
  mfaEnabled: boolean;
  idleTimeoutMinutes: number;
  remainingBackupCodes: number;
  lastLoginAt: string | null;
  setupCompletedAt: string | null;
  storageMode: string;
}

export default function AdminSecurityPage() {
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [status, setStatus] = useState<SecuritySummary | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAudit = async () => {
    setLoading(true);
    try {
      const res = await adminFetch('/api/admin/audit');
      const data = await res.json();
      setLogs(data.logs || []);
      setStatus(data.securityStatus || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminFetch('/api/admin/audit')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setLogs(data.logs || []);
        setStatus(data.securityStatus || null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Owner Security &amp; Audit Logs</h1>
          <p className="text-sm text-gray-500">
            Single-owner authorization enforcement, 2FA protection, and chronological security telemetry.
          </p>
        </div>
        <button
          type="button"
          onClick={loadAudit}
          className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-800 hover:border-gray-900 cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Logs</span>
        </button>
      </div>

      {status && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Authorized Owner</span>
            </div>
            <p className="mt-2 text-sm font-bold text-gray-900 truncate">{status.ownerEmail}</p>
            <p className="mt-1 text-[11px] text-emerald-700 font-semibold">Single-Owner Lock Active</p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
              <KeyRound className="h-4 w-4 text-sky-600" />
              <span>2FA &amp; Backup Codes</span>
            </div>
            <p className="mt-2 text-sm font-bold text-gray-900">
              TOTP Enforced ({status.remainingBackupCodes} backup left)
            </p>
            <p className="mt-1 text-[11px] text-gray-500">Bcrypt cost-12 password hash</p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
              <Clock className="h-4 w-4 text-gray-500" />
              <span>Inactivity Session Timeout</span>
            </div>
            <p className="mt-2 text-sm font-bold text-gray-900">{status.idleTimeoutMinutes} minutes</p>
            <p className="mt-1 text-[11px] text-gray-500">HTTP-only + SameSite=Strict + CSRF</p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-xs font-medium text-gray-500">Last Verified Login</p>
            <p className="mt-2 text-sm font-bold text-gray-900">
              {status.lastLoginAt ? formatDate(status.lastLoginAt) : 'Active session'}
            </p>
            <p className="mt-1 text-[11px] text-gray-500 capitalize">Store: {status.storageMode}</p>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
        <div className="px-5 py-4 border-b border-gray-200">
          <h2 className="text-base font-bold text-gray-900">Security Event History</h2>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 border-b border-gray-200 font-semibold text-gray-600">
            <tr>
              <th className="px-4 py-3">Timestamp</th>
              <th className="px-4 py-3">Event</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actor / Email</th>
              <th className="px-4 py-3">IP Address</th>
              <th className="px-4 py-3">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  Loading security logs...
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-500">
                  No security events recorded yet.
                </td>
              </tr>
            ) : (
              logs.map((row) => (
                <tr key={row.id}>
                  <td className="px-4 py-3 whitespace-nowrap text-gray-500">
                    {new Date(row.created_at).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-gray-900">
                    {row.event_type}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                        row.status === 'success'
                          ? 'bg-emerald-50 text-emerald-700'
                          : row.status === 'blocked'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{row.actor_email || '—'}</td>
                  <td className="px-4 py-3 font-mono text-gray-600">{row.ip_address || '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{row.detail || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
