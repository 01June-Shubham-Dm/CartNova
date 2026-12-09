'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, Mail, ShieldCheck, KeyRound, AlertCircle, Eye, EyeOff, ArrowRight } from 'lucide-react';
import BrandWordmark from '@/components/ui/BrandWordmark';

function OwnerLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawRedirect = searchParams.get('redirect') || '/admin';
  const redirectPath = rawRedirect.startsWith('/admin') ? rawRedirect : '/admin';
  const reason = searchParams.get('reason');
  const loggedOut = searchParams.get('loggedOut');

  const [checking, setChecking] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [secretConfigured, setSecretConfigured] = useState(true);
  const [step, setStep] = useState<'credentials' | 'mfa'>('credentials');
  const [useBackupCode, setUseBackupCode] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth/status', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setSecretConfigured(data.secretConfigured !== false);
        setSetupRequired(Boolean(data.setupRequired));
        if (data.authenticated) {
          router.replace(redirectPath);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [redirectPath, router]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.setupRequired) setSetupRequired(true);
        setError(data.error || 'Authentication failed.');
        setLoading(false);
        return;
      }
      setStep('mfa');
      setPassword('');
    } catch {
      setError('Unable to reach authentication service.');
    } finally {
      setLoading(false);
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(
          useBackupCode
            ? { recoveryCode: recoveryCode.trim() }
            : { code: totpCode.trim() }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || '2FA verification failed.');
        setLoading(false);
        return;
      }
      router.replace(redirectPath);
      router.refresh();
    } catch {
      setError('Unable to verify 2FA right now.');
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
      <div className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <Image
            src="/logo.png"
            alt="CartNova Logo"
            width={72}
            height={72}
            priority
            className="mx-auto h-18 w-18 rounded-full object-cover border border-gray-200 shadow-sm"
          />
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-[11px] font-semibold text-sky-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Owner-Only Admin Portal</span>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-[#021331] flex items-baseline justify-center gap-2 flex-wrap">
            <BrandWordmark variant="light" suffix="Admin" className="text-2xl leading-none" />
          </h1>
          <p className="mt-1.5 text-xs text-gray-500">
            Restricted strictly to the verified website owner. Public registration is disabled.
          </p>
        </div>

        {!secretConfigured && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            Production security requires <code className="font-mono">ADMIN_SESSION_SECRET</code> (32+ chars) in server environment variables.
          </div>
        )}

        {reason === 'expired' && !error && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            Your admin session expired due to inactivity. Please sign in again.
          </div>
        )}

        {loggedOut === '1' && !error && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-800">
            You have been securely signed out.
          </div>
        )}

        {!checking && setupRequired && (
          <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50 p-4 text-xs text-sky-900 space-y-2">
            <p className="font-semibold">Initial Owner Setup Required</p>
            <p>Configure your authorized owner password and 2FA authenticator before logging in.</p>
            <Link
              href="/admin/setup"
              className="inline-flex items-center gap-1 font-semibold text-sky-700 underline"
            >
              <span>Complete One-Time Owner Setup</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {error && (
          <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3.5 flex items-start gap-2.5 text-xs text-red-800">
            <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {step === 'credentials' ? (
          <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="owner-email" className="block text-xs font-semibold text-gray-700 mb-1.5">
                Authorized Owner Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="owner-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter owner email"
                  className="w-full rounded-xl border border-gray-200 pl-10 pr-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="owner-password" className="block text-xs font-semibold text-gray-700">
                  Owner Password
                </label>
                <Link href="/admin/recover" className="text-[11px] font-semibold text-sky-600 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  id="owner-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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

            <button
              type="submit"
              disabled={loading || setupRequired}
              className="w-full rounded-full bg-[#021331] px-6 py-3 text-sm font-semibold text-white hover:bg-sky-600 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Verifying...' : 'Continue to 2FA Verification'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleMfaSubmit} className="mt-6 space-y-4">
            <div className="rounded-xl bg-gray-50 border border-gray-200 p-3 text-xs text-gray-700">
              Password verified for <span className="font-semibold text-gray-900">{email}</span>. Enter your two-factor code to unlock the dashboard.
            </div>

            {!useBackupCode ? (
              <div>
                <label htmlFor="owner-totp" className="block text-xs font-semibold text-gray-700 mb-1.5">
                  6-Digit Authenticator Code
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <input
                    id="owner-totp"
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
            ) : (
              <div>
                <label htmlFor="owner-backup" className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Single-Use Backup Recovery Code
                </label>
                <input
                  id="owner-backup"
                  type="text"
                  required
                  value={recoveryCode}
                  onChange={(e) => setRecoveryCode(e.target.value)}
                  placeholder="XXXX-XXXX"
                  className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-mono uppercase text-gray-900 focus:border-gray-900 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#021331] px-6 py-3 text-sm font-semibold text-white hover:bg-sky-600 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Verifying 2FA...' : 'Unlock Admin Dashboard'}
            </button>

            <div className="flex items-center justify-between text-xs pt-1">
              <button
                type="button"
                onClick={() => {
                  setUseBackupCode(!useBackupCode);
                  setError('');
                }}
                className="font-semibold text-sky-600 hover:underline cursor-pointer"
              >
                {useBackupCode ? 'Use Authenticator App Code' : 'Use Single-Use Backup Code'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setTotpCode('');
                  setRecoveryCode('');
                  setError('');
                }}
                className="text-gray-500 hover:text-gray-900 cursor-pointer"
              >
                Start Over
              </button>
            </div>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-gray-100 text-center">
          <Link href="/" className="text-xs font-medium text-gray-500 hover:text-gray-900">
            ← Return to Public Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-20">
          <div className="h-96 rounded-3xl skeleton" />
        </div>
      }
    >
      <OwnerLoginContent />
    </Suspense>
  );
}
