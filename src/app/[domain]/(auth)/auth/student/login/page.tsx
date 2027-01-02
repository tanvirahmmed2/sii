'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
import { authFetch } from 'src/app/[domain]/(auth)/auth/api';

export default function StudentLoginPage() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const { website, getApiEndpoint, tenantUrl } = useTenantWebsite();
  const [identifier, setIdentifier] = useState<any>('');
  const [password, setPassword] = useState<any>('');
  const [showPassword, setShowPassword] = useState<any>(false);
  const [loading, setLoading] = useState<any>(false);
  const [statusFeedback, setStatusFeedback] = useState<any>(null);
  const [lockoutState, setLockoutState] = useState<any>({
    isLocked: false,
    remainingSeconds: 0,
    message: '',
  });

  useEffect(() => {
    if (lockoutState.remainingSeconds <= 0) return;
    const interval = setInterval(() => {
      setLockoutState((prev: any) => {
        if (prev.remainingSeconds <= 1) {
          return { isLocked: false, remainingSeconds: 0, message: '' };
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutState.remainingSeconds]);

  const formatLockoutTimer = (seconds: any) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setStatusFeedback(null);
    if (!identifier.trim() || !password) {
      toast.error('Registration number, email, or phone number and password are required.');
      return;
    }
    setLoading(true);
    setLockoutState({ isLocked: false, remainingSeconds: 0, message: '' });
    try {
      const response = await authFetch(getApiEndpoint, 'student/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 429 && data.locked) {
          const seconds =
            Number(data.remainingSeconds) ||
            (Number(data.remainingMinutes) ? data.remainingMinutes * 60 : 900);
          setLockoutState({
            isLocked: true,
            remainingSeconds: seconds,
            message:
              data.error ||
              'Too many consecutive failed login attempts. Your account has been temporarily locked.',
          });
          return;
        }
        if (data.admissionFeePending) {
          setStatusFeedback({
            status: 'admission_fee_pending',
            message: data.error,
          });
        } else if (data.verification_status) {
          setStatusFeedback({
            status: data.verification_status,
            message: data.error,
          });
        }
        throw new Error(data.error || 'Failed to authenticate.');
      }
      toast.success(data.message || 'Logged in successfully!');
      router.push(tenantUrl('/student'));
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
            <p className="text-fg">{lockoutState.message}</p>
            <div className="flex items-center justify-between font-mono font-semibold pt-1 border-t border-primary-border tabular-nums">
              <span>{t("Time Remaining")}:</span>
              <span>{formatLockoutTimer(lockoutState.remainingSeconds)}</span>
            </div>
          </div>
        )}

        {statusFeedback && (
          <div
            className={`p-2.5 text-xs space-y-1 border ${
              statusFeedback.status === 'submitted'
                ? 'bg-secondary-soft border-secondary-border text-secondary-dark dark:text-secondary-light'
                : 'bg-primary-soft border-primary-border text-primary'
            }`}
          >
            <p className="text-fg-muted">{statusFeedback.message}</p>
            {statusFeedback.status === 'pending_setup' && (
              <Link href={tenantUrl('/auth/student/setup')} className="font-semibold underline text-primary inline-block">
                {t("Account Setup")}
              </Link>
            )}
            {statusFeedback.status === 'admission_fee_pending' && (
              <div className="flex flex-wrap gap-3">
                <Link href={tenantUrl('/pay/education-fees')} className="font-semibold underline text-primary">
                  {t("Pay Fee")}
                </Link>
                <Link href={tenantUrl('/contact')} className="underline text-fg-muted hover:text-fg">
                  {t("Contact")}
                </Link>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t("Registration No, Email, or Phone")} *
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e: any) => setIdentifier(e.target.value)}
              disabled={loading || lockoutState.isLocked}
              className="input-style w-full text-xs"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-fg-muted">
                {t("Password")} *
              </label>
              <Link
                href={tenantUrl('/auth/student/recovery')}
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
                onChange={(e: any) => setPassword(e.target.value)}
                disabled={loading || lockoutState.isLocked}
                className="input-style w-full pr-12 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-fg-subtle hover:text-fg cursor-pointer select-none"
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
          <Link href={tenantUrl('/auth')} className="hover:text-fg hover:underline">
            {t("Back")}
          </Link>
          <Link href={tenantUrl('/auth/student/setup')} className="text-primary hover:underline">
            {t("Account Setup")}
          </Link>
        </div>
      </div>
    </div>
  );
}
