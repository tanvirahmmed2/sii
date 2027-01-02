'use client';
import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { FiEye, FiEyeOff, FiCheckCircle } from 'react-icons/fi';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
import { authFetch } from 'src/app/[domain]/(auth)/auth/api';

function AdminRecoveryInner() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialToken = searchParams.get('token') || '';
  const initialIdentifier = searchParams.get('email') || searchParams.get('identifier') || '';
  const { getApiEndpoint, tenantUrl } = useTenantWebsite();

  const [step, setStep] = useState<any>(initialToken ? 'reset' : 'request');
  const [identifier, setIdentifier] = useState<any>(initialIdentifier);
  const [channel, setChannel] = useState<any>('email');
  const [token, setToken] = useState<any>(initialToken);
  const [newPassword, setNewPassword] = useState<any>('');
  const [confirmPassword, setConfirmPassword] = useState<any>('');
  const [showPassword, setShowPassword] = useState<any>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<any>(false);
  const [loading, setLoading] = useState<any>(false);
  const [cooldown, setCooldown] = useState<any>(0);
  const [success, setSuccess] = useState<any>(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev: any) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleRequestCode = async (e: any, customChannel: any = null) => {
    if (e && e.preventDefault) e.preventDefault();
    const activeChannel = customChannel || channel;
    if (cooldown > 0 && activeChannel === channel) return;
    const cleanId = identifier.trim();
    if (!cleanId) {
      toast.error('Email address or phone number is required.');
      return;
    }
    setLoading(true);
    try {
      const response = await authFetch(getApiEndpoint, 'admin-panel/recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: cleanId,
          channel: activeChannel,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to dispatch recovery code.');
      }
      setChannel('email');
      setCooldown(60);
      setStep('reset');
      toast.success(data.message || 'Recovery code and link sent via email.');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: any) => {
    e.preventDefault();
    const cleanToken = token.trim();
    if (!cleanToken) {
      toast.error('Recovery code is required.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const response = await authFetch(getApiEndpoint, 'admin-panel/recovery', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          token: cleanToken,
          password: newPassword,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to reset password.');
      }
      toast.success(data.message || 'Password reset successfully!');
      setSuccess(true);
      setTimeout(() => {
        router.push(tenantUrl('/auth/access/admin/login'));
      }, 2000);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="space-y-3 text-center py-4">
        <p className="text-xs font-semibold text-secondary">{t("Password updated.")}</p>
        <Link href={tenantUrl('/auth/access/admin/login')} className="inline-block magic-btn-primary text-xs px-4 py-1.5">
          {t("Login")}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {step === 'request' ? (
        <form onSubmit={(e: any) => handleRequestCode(e)} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t("Email or Phone")} *
            </label>
            <input
              type="text"
              required
              autoComplete="username"
              autoFocus
              value={identifier}
              onChange={(e: any) => setIdentifier(e.target.value)}
              disabled={loading}
              className="input-style w-full text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {loading ? t('Sending...') : t('Send Code')}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t("Recovery Code")} ({identifier || 'account'}) *
            </label>
            <input
              type="text"
              required
              maxLength={6}
              autoFocus
              value={token}
              onChange={(e: any) => setToken(e.target.value.replace(/[^0-9]/g, ''))}
              disabled={loading}
              className="input-style w-full text-center text-base font-mono tracking-widest tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t("New Password")} *
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={newPassword}
                onChange={(e: any) => setNewPassword(e.target.value)}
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

          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t("Confirm Password")} *
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e: any) => setConfirmPassword(e.target.value)}
                disabled={loading}
                className="input-style w-full pr-10 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-fg-subtle hover:text-fg cursor-pointer"
              >
                {showConfirmPassword ? <FiEyeOff size={14} /> : <FiEye size={14} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || token.length !== 6 || newPassword.length < 6}
            className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {loading ? t('Updating...') : t('Reset Password')}
          </button>

          <div className="flex items-center justify-between pt-2 border-t border-border text-xs">
            <button
              type="button"
              onClick={() => setStep('request')}
              className="text-fg-muted hover:text-fg hover:underline cursor-pointer"
            >
              {t("Back")}
            </button>

            <button
              type="button"
              onClick={(e: any) => handleRequestCode(e, channel)}
              disabled={loading || cooldown > 0}
              className="text-primary hover:underline font-medium cursor-pointer disabled:opacity-50 tabular-nums"
            >
              {cooldown > 0 ? `${cooldown}s` : t('Resend')}
            </button>
          </div>
        </form>
      )}

      <div className="pt-2 text-xs border-t border-border">
        <Link href={tenantUrl('/auth/access/admin/login')} className="text-primary hover:underline">
          {t("Back to Login")}
        </Link>
      </div>
    </div>
  );
}

export default function AdminRecoveryPage() {
  const { t } = useTranslation('common');

  return (
    <div className="w-full min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border p-5 space-y-4">
        <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
          {t("Password Recovery")}
        </h1>

        <Suspense
          fallback={
            <div className="py-8 flex items-center justify-center">
              <div className="loader loader-md" />
            </div>
          }
        >
          <AdminRecoveryInner />
        </Suspense>
      </div>
    </div>
  );
}
