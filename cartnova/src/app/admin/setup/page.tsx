'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, Lock, Mail, KeyRound, Eye, EyeOff, AlertCircle, CheckCircle2, Copy } from 'lucide-react';
import BrandWordmark from '@/components/ui/BrandWordmark';

export default function AdminSetupPage() {
  const [checking, setChecking] = useState(true);
  const [lockedOut, setLockedOut] = useState(false);
  const [requiresSetupToken, setRequiresSetupToken] = useState(false);
  const [step, setStep] = useState<'init' | 'complete' | 'done'>('init');

  const [email, setEmail] = useState('');
  const [setupToken, setSetupToken] = useState('');
  const [totpSecret, setTotpSecret] = useState('');
  const [otpAuthUri, setOtpAuthUri] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/auth/status', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (!data.setupRequired) {
          setLockedOut(true);
        }
        setRequiresSetupToken(Boolean(data.requiresSetupToken));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleInit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          action: 'init',
          email: email.trim(),
          setupToken: setupToken.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 403 && String(data.error || '').includes('already been completed')) {
          setLockedOut(true);
        }
        setError(data.error || 'Could not start initial setup.');
        setLoading(false);
        return;
      }
      setTotpSecret(data.totpSecret || '');
      setOtpAuthUri(data.otpAuthUri || '');
      setStep('complete');
    } catch {
      setError('Unable to reach server setup endpoint.');
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          action: 'complete',
          email: email.trim(),
          setupToken: setupToken.trim(),
          password,
          totpCode: totpCode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not complete setup.');
        setLoading(false);
        return;
      }
      setRecoveryCodes(data.recoveryCodes || []);
      setPassword('');
      setConfirmPassword('');
      setStep('done');
    } catch {
      setError('Unable to finalize owner setup.');
    } finally {
      setLoading(false);
    }
  };

  const copyText = (txt: string) => {
    navigator.clipboard?.writeText(txt);
    setCopiedSecret(true);
    setTimeout(() => setCopiedSecret(false), 2000);
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-14 sm:py-20">
      <div className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#021331] text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#021331]">Initial Owner Admin Setup</h1>
          <p className="mt-1.5 text-xs text-gray-500">
            One-time setup for the sole website owner. Permanently locks after completion.
          </p>
          <div className="mt-2">
            <BrandWordmark variant="light" suffix="Security" className="text-sm leading-none" />
          </div>
        </div>

        {checking ? (
          <div className="mt-6 h-40 rounded-2xl skeleton" />
        ) : lockedOut ? (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5 text-center space-y-3">
            <p className="text-sm font-bold text-red-900">Setup Permanently Locked</p>
            <p className="text-xs text-red-800">
              An authorized owner account has already been configured. Setup cannot be reused or accessed again.
            </p>
            <Link
              href="/admin/login"
              className="inline-flex rounded-full bg-[#021331] px-5 py-2.5 text-xs font-semibold text-white hover:bg-sky-600"
            >
              Go to Owner Login
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3.5 flex items-start gap-2.5 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {step === 'init' && (
              <form onSubmit={handleInit} className="mt-6 space-y-4">
                <div>
                  <label htmlFor="setup-email" className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Authorized Owner Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      id="setup-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter server-authorized owner email"
                      className="w-full rounded-xl border border-gray-200 pl-10 pr-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                    />
                  </div>
                </div>

                {requiresSetupToken && (
                  <div>
                    <label htmlFor="setup-token" className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Server Setup Token (`ADMIN_SETUP_TOKEN`)
                    </label>
                    <input
                      id="setup-token"
                      type="password"
                      required
                      value={setupToken}
                      onChange={(e) => setSetupToken(e.target.value)}
                      placeholder="Paste ADMIN_SETUP_TOKEN from server environment"
                      className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-mono text-gray-900 focus:border-gray-900 focus:outline-none"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[#021331] px-6 py-3 text-sm font-semibold text-white hover:bg-sky-600 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Generating 2FA Key...' : 'Verify Owner & Generate 2FA Key'}
                </button>
              </form>
            )}

            {step === 'complete' && (
              <form onSubmit={handleComplete} className="mt-6 space-y-4">
                <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 space-y-2 text-xs text-sky-950">
                  <p className="font-bold">Step 1: Add to Google Authenticator / 2FA App</p>
                  <p className="text-sky-900">
                    Open your Authenticator app, add a Time-Based (TOTP) key manually, and enter this secret:
                  </p>
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-sky-200 px-3 py-2 font-mono text-xs font-bold text-gray-900 break-all">
                    <span>{totpSecret}</span>
                    <button
                      type="button"
                      onClick={() => copyText(totpSecret)}
                      className="inline-flex items-center gap-1 shrink-0 rounded-lg bg-sky-100 px-2 py-1 text-[11px] font-sans font-semibold text-sky-800 cursor-pointer"
                    >
                      <Copy className="h-3 w-3" />
                      <span>{copiedSecret ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-sky-800 break-all">
                    URI: <span className="font-mono">{otpAuthUri}</span>
                  </p>
                </div>

                <div>
                  <label htmlFor="setup-pw" className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Create Strong Password (min. 12 chars, upper/lower/digit/symbol)
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      id="setup-pw"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={12}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create owner password"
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
                  <label htmlFor="setup-pw2" className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Confirm Password
                  </label>
                  <input
                    id="setup-pw2"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={12}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-xl border border-gray-200 px-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="setup-totp" className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Enter 6-Digit Code From Authenticator App to Confirm
                  </label>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      id="setup-totp"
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

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-full bg-[#021331] px-6 py-3 text-sm font-semibold text-white hover:bg-sky-600 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {loading ? 'Encrypting & Locking Setup...' : 'Save Owner Credentials & Enable 2FA'}
                </button>
              </form>
            )}

            {step === 'done' && (
              <div className="mt-6 space-y-4">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-2.5 text-xs text-emerald-900">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-bold">Owner Account Created & Setup Locked!</p>
                    <p className="mt-1">
                      Save these single-use backup recovery codes offline. They will never be shown again and are required if you forget your password or lose your authenticator.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-2xl border border-gray-200 bg-gray-50 p-4 font-mono text-xs font-semibold text-gray-900">
                  {recoveryCodes.map((code) => (
                    <div key={code} className="rounded-lg bg-white border border-gray-200 px-3 py-2 text-center">
                      {code}
                    </div>
                  ))}
                </div>

                <Link
                  href="/admin"
                  className="block w-full text-center rounded-full bg-[#021331] px-6 py-3 text-sm font-semibold text-white hover:bg-sky-600 transition-colors"
                >
                  Continue to Admin Dashboard →
                </Link>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
