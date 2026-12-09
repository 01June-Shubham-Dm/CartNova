'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ShieldAlert, Mail, Lock, KeyRound, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';

function RecoverContent() {
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get('token') || '';

  const [email, setEmail] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [regenerateCodes, setRegenerateCodes] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [newBackupCodes, setNewBackupCodes] = useState<string[]>([]);
  const [emailStatusMsg, setEmailStatusMsg] = useState('');

  const handleRequestEmail = async () => {
    setError('');
    setEmailStatusMsg('');
    if (!email.trim()) {
      setError('Enter the authorized owner email address first.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          mode: 'request-email-reset',
          email: email.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not send recovery email.');
      } else {
        setEmailStatusMsg(data.message || 'Recovery email dispatched.');
      }
    } catch {
      setError('Network error while requesting recovery email.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(
          tokenParam
            ? {
                mode: 'complete-email-reset',
                email: email.trim(),
                token: tokenParam,
                totpCode: totpCode.trim(),
                newPassword,
                regenerateBackupCodes: regenerateCodes,
              }
            : {
                mode: 'reset-with-2fa',
                email: email.trim(),
                totpCode: totpCode.trim(),
                recoveryCode: recoveryCode.trim(),
                newPassword,
                regenerateBackupCodes: regenerateCodes,
              }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Recovery verification failed.');
        setLoading(false);
        return;
      }
      setSuccessMsg(data.message || 'Password updated.');
      setNewBackupCodes(data.recoveryCodes || []);
      setNewPassword('');
      setConfirmPassword('');
    } catch {
      setError('Unable to complete password recovery.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <div className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#021331] text-white">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#021331]">Owner Account Recovery</h1>
          <p className="mt-1.5 text-xs text-gray-500">
            Verify ownership using your authorized email, Authenticator 2FA, and a single-use backup code (or recovery email token).
          </p>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3.5 flex items-start gap-2.5 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {emailStatusMsg && (
          <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs text-sky-900">
            {emailStatusMsg}
          </div>
        )}

        {successMsg ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-2.5 text-xs text-emerald-900">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
            {newBackupCodes.length > 0 && (
              <div className="grid grid-cols-2 gap-2 rounded-2xl border border-gray-200 bg-gray-50 p-3 font-mono text-xs font-semibold text-gray-900">
                {newBackupCodes.map((c) => (
                  <div key={c} className="rounded-lg bg-white border border-gray-200 px-2 py-1.5 text-center">
                    {c}
                  </div>
                ))}
              </div>
            )}
            <Link
              href="/admin/login"
              className="block w-full text-center rounded-full bg-[#021331] px-6 py-3 text-sm font-semibold text-white hover:bg-sky-600"
            >
              Sign In With New Password →
            </Link>
          </div>
        ) : (
          <form onSubmit={handleReset} className="mt-6 space-y-4">
            <div>
              <label htmlFor="rec-email" className="block text-xs font-semibold text-gray-700 mb-1.5">
                Authorized Owner Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="rec-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter owner email"
                  className="w-full rounded-xl border border-gray-200 pl-10 pr-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rec-totp" className="block text-xs font-semibold text-gray-700 mb-1.5">
                6-Digit Authenticator 2FA Code
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="rec-totp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-full rounded-xl border border-gray-200 pl-10 pr-4 py-2.5 text-sm font-mono tracking-[0.25em] text-gray-900 focus:border-gray-900 focus:outline-none"
                />
              </div>
            </div>

            {!tokenParam && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="rec-backup" className="block text-xs font-semibold text-gray-700">
                    Single-Use Backup Recovery Code
                  </label>
                  <button
                    type="button"
                    onClick={handleRequestEmail}
                    className="text-[11px] font-semibold text-sky-600 hover:underline cursor-pointer"
                  >
                    Send email link instead
                  </button>
                </div>
                <input
                  id="rec-backup"
                  type="text"
                  required
                  value={recoveryCode}
                  onChange={(e) => setRecoveryCode(e.target.value)}
                  placeholder="XXXX-XXXX"
                  className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-mono uppercase text-gray-900 focus:border-gray-900 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="rec-pw" className="block text-xs font-semibold text-gray-700 mb-1.5">
                New Strong Password (12+ chars)
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="rec-pw"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={12}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-gray-200 pl-10 pr-10 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="rec-pw2" className="block text-xs font-semibold text-gray-700 mb-1.5">
                Confirm New Password
              </label>
              <input
                id="rec-pw2"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={12}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer">
              <input
                type="checkbox"
                checked={regenerateCodes}
                onChange={(e) => setRegenerateCodes(e.target.checked)}
              />
              <span>Generate fresh 8 backup recovery codes</span>
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#021331] px-6 py-3 text-sm font-semibold text-white hover:bg-sky-600 transition-colors cursor-pointer disabled:opacity-60"
            >
              {loading ? 'Updating Credentials...' : 'Reset Owner Password'}
            </button>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-gray-100 text-center">
          <Link href="/admin/login" className="text-xs font-medium text-sky-600 hover:underline">
            ← Back to Owner Login
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminRecoverPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-20">
          <div className="h-96 rounded-3xl skeleton" />
        </div>
      }
    >
      <RecoverContent />
    </Suspense>
  );
}
