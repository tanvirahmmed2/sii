'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { FiEye, FiEyeOff, FiAlertCircle } from 'react-icons/fi';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
import { authFetch } from 'src/app/[domain]/(auth)/auth/api';

export default function AdminLoginPage() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const { website, getApiEndpoint, tenantUrl } = useTenantWebsite();
  const [step, setStep] = useState<any>('credentials');
  const [identifier, setIdentifier] = useState<any>('');
  const [password, setPassword] = useState<any>('');
  const [showPassword, setShowPassword] = useState<any>(false);
  const [twoFactorCode, setTwoFactorCode] = useState<any>('');
  const [channel, setChannel] = useState<any>('email');
  const [hasPhone, setHasPhone] = useState<any>(false);
  const [hasEmail, setHasEmail] = useState<any>(false);
  const [maskedTarget, setMaskedTarget] = useState<any>('');
  const [loading, setLoading] = useState<any>(false);
  const [resending, setResending] = useState<any>(false);
  const [cooldown, setCooldown] = useState<any>(0);
  const [lockoutError, setLockoutError] = useState<any>('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev: any) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleCredentialsSubmit = async (e: any, customChannel: any = null) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      toast.error('Email address or phone number and password are required.');
      return;
    }
    setLoading(true);
    setLockoutError('');
    try {
      const activeChannel = customChannel || channel;
      const response = await authFetch(getApiEndpoint, 'admin-panel/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: cleanId,
          password,
          channel: activeChannel,
        }),
      });
      const data = await response.json();
      if (!response.ok && response.status === 429 && data.locked) {
        setLockoutError(data.error || 'Your account is temporarily locked.');
        toast.error(data.error || 'Account locked due to multiple failed attempts.');
        return;
      }
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Failed to authenticate.');
      }
      if (data.twoFactorRequired || data.requires2FA) {
        setStep('2fa');
        setChannel('email');
        setHasPhone(Boolean(data.hasPhone));
        setHasEmail(Boolean(data.hasEmail));
        setMaskedTarget(data.email || 'your email');
        setCooldown(60);
        toast.success(data.message || 'Verification code dispatched.');
      } else {
        toast.success(data.message || 'Logged in successfully!');
        router.refresh();
        router.push(tenantUrl('/admin-panel'));
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: any) => {
    e.preventDefault();
    const cleanCode = twoFactorCode.trim();
    if (!cleanCode || cleanCode.length !== 6) {
      toast.error('Please enter the complete 6-digit security code.');
      return;
    }
    setLoading(true);
    try {
      const response = await authFetch(getApiEndpoint, 'admin-panel/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          code: cleanCode,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Two-factor verification failed.');
      }
      toast.success(data.message || 'Verification successful!');
      router.refresh();
      router.push(tenantUrl('/admin-panel'));
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async (targetChannel: any = null) => {
    if (resending || cooldown > 0) return;
    const activeChannel = targetChannel || channel;
    setResending(true);
    try {
      const response = await authFetch(getApiEndpoint, 'admin-panel/resend-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          channel: activeChannel,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Failed to resend code.');
      }
      setChannel('email');
      setCooldown(60);
      toast.success(data.message || 'New verification code sent via email.');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="w-full min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border p-5 space-y-4">
        <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
          {step === '2fa' ? t("Verify Code") : t("Login")}
        </h1>

        {lockoutError && (
          <div className="p-2.5 bg-primary-soft border border-primary-border flex items-start gap-2 text-xs text-primary">
            <FiAlertCircle className="mt-0.5 shrink-0" />
            <div>{lockoutError}</div>
          </div>
        )}

        {step === '2fa' ? (
          <form onSubmit={handleOtpSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("6-Digit Code")} ({maskedTarget || identifier}) *
              </label>
              <input
                type="text"
                required
                maxLength={6}
                autoFocus
                value={twoFactorCode}
                onChange={(e: any) => setTwoFactorCode(e.target.value.replace(/[^0-9]/g, ''))}
                disabled={loading}
                className="input-style w-full text-center text-base font-mono tracking-widest tabular-nums"
              />
            </div>

            <button
              type="submit"
              disabled={loading || twoFactorCode.length !== 6}
              className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {loading ? t('Verifying...') : t('Verify')}
            </button>

            <div className="flex items-center justify-between pt-2 border-t border-border text-xs">
              <button
                type="button"
                onClick={() => setStep('credentials')}
                className="text-fg-muted hover:text-fg hover:underline cursor-pointer"
              >
                {t("Back")}
              </button>

              <button
                type="button"
                onClick={() => handleResendCode(channel)}
                disabled={resending || cooldown > 0}
                className="text-primary hover:underline font-medium cursor-pointer disabled:opacity-50 tabular-nums"
              >
                {cooldown > 0 ? `${cooldown}s` : (resending ? t('Sending...') : t('Resend'))}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={(e: any) => handleCredentialsSubmit(e)} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("Email or Phone")} *
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e: any) => setIdentifier(e.target.value)}
                disabled={loading}
                className="input-style w-full text-xs"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-fg-muted">
                  {t("Password")} *
                </label>
                <Link
                  href={tenantUrl('/auth/access/admin/recovery')}
                  className="text-xs text-primary hover:underline"
                >
                  {t("Forgot password?")}
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e: any) => setPassword(e.target.value)}
                  disabled={loading}
                  className="input-style w-full pr-10 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg cursor-pointer"
                >
                  {showPassword ? <FiEyeOff size={14} /> : <FiEye size={14} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {loading ? t('Signing in...') : t('Sign In')}
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-fg-muted">
          <Link href={tenantUrl('/auth/access')} className="hover:text-fg hover:underline">
            {t("Back")}
          </Link>
        </div>
      </div>
    </div>
  );
}
