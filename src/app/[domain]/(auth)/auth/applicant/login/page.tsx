'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
import { authFetch } from 'src/app/[domain]/(auth)/auth/api';

export default function ApplicantLoginPage() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const { website, getApiEndpoint, tenantUrl } = useTenantWebsite();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lockoutState, setLockoutState] = useState<{
    isLocked: boolean;
    remainingSeconds: number;
    message: string;
  }>({ isLocked: false, remainingSeconds: 0, message: '' });

  useEffect(() => {
    if (lockoutState.remainingSeconds <= 0) return;
    const interval = setInterval(() => {
      setLockoutState((prev) =>
        prev.remainingSeconds <= 1
          ? { isLocked: false, remainingSeconds: 0, message: '' }
          : { ...prev, remainingSeconds: prev.remainingSeconds - 1 }
      );
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutState.remainingSeconds]);

  const formatTimer = (s: number) => `${Math.floor(s / 60)}:${s % 60 < 10 ? '0' : ''}${s % 60}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      toast.error('Email/phone and password are required.');
      return;
    }
    setLoading(true);
    try {
      const res = await authFetch(getApiEndpoint, 'applicant/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'login',
          identifier: identifier.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.requiresVerification) {
          toast.error(data.error || 'Verify your email first.');
          router.push(tenantUrl(`/auth/applicant/verify?email=${encodeURIComponent(data.email || identifier.trim())}`));
          return;
        }
        if (res.status === 429 && data.locked) {
          setLockoutState({
            isLocked: true,
            remainingSeconds: Number(data.remainingSeconds) || 900,
            message: data.error || 'Too many failed attempts. Account temporarily locked.',
          });
          return;
        }
        throw new Error(data.error || 'Sign in failed.');
      }
      toast.success(data.message || 'Welcome to Applicant Portal!');
      router.push(tenantUrl('/applicant'));
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border p-5 space-y-4">
        <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
          {t("Login")}
        </h1>

        {lockoutState.isLocked && (
          <div className="p-2.5 border border-primary-border bg-primary-soft text-primary text-xs space-y-1">
            <div className="font-medium">{lockoutState.message}</div>
            <div className="tabular-nums font-mono">{t("Time Remaining")}: {formatTimer(lockoutState.remainingSeconds)}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t("Email or Phone")} *
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="input-style w-full text-xs"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-fg-muted">
                {t("Password")} *
              </label>
              <Link
                href={tenantUrl('/auth/applicant/recovery')}
                className="text-xs text-primary hover:underline"
              >
                {t("Forgot password?")}
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-style w-full pr-12 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-fg-subtle hover:text-fg cursor-pointer"
              >
                {showPassword ? t('Hide') : t('Show')}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || lockoutState.isLocked}
            className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {loading ? t('Signing in...') : t('Sign In')}
          </button>
        </form>

        <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-fg-muted">
          <Link href={tenantUrl('/auth/applicant/register')} className="text-primary hover:underline">
            {t("Register")}
          </Link>
          <Link href={tenantUrl('/admission')} className="hover:text-fg hover:underline">
            {t("Admissions")}
          </Link>
        </div>
      </div>
    </div>
  );
}
