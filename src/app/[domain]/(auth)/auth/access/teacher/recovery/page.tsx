'use client';
import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
import { authFetch } from 'src/app/[domain]/(auth)/auth/api';

function TeacherRecoveryInner() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlToken = searchParams.get('token') || '';
  const { website, getApiEndpoint, tenantUrl } = useTenantWebsite();

  const [step, setStep] = useState<any>(() => (urlToken ? 2 : 1));
  const [identifier, setIdentifier] = useState<any>('');
  const [selectedChannel] = useState<any>('email');
  const [recoveryToken, setRecoveryToken] = useState<any>(() => urlToken);
  const [newPassword, setNewPassword] = useState<any>('');
  const [confirmPassword, setConfirmPassword] = useState<any>('');
  const [showNewPassword, setShowNewPassword] = useState<any>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<any>(false);
  const [loading, setLoading] = useState<any>(false);

  const handleRequestToken = async (e: any) => {
    e.preventDefault();
    if (!identifier.trim()) {
      toast.error('Email address or phone number is required.');
      return;
    }
    setLoading(true);
    try {
      const response = await authFetch(getApiEndpoint, 'teacher/recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          channel: selectedChannel,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Failed to dispatch recovery code.');
      }
      toast.success(data.message || 'Recovery code dispatched successfully.');
      setStep(2);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: any) => {
    e.preventDefault();
    if (!recoveryToken.trim() || !newPassword || !confirmPassword) {
      toast.error('All fields are required.');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters in length.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const response = await authFetch(getApiEndpoint, 'teacher/recovery', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: recoveryToken.trim(),
          recovery_token: recoveryToken.trim(),
          password: newPassword,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Failed to reset password.');
      }
      toast.success(data.message || 'Password reset successfully! Redirecting to login...');
      setTimeout(() => router.push(tenantUrl('/auth/access/teacher/login')), 1500);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
        {step === 1 ? t("Password Recovery") : t("Reset Password")}
      </h1>

      {step === 1 ? (
        <form onSubmit={handleRequestToken} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t("Email or Phone")} *
            </label>
            <input
              type="text"
              required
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
              {t("Recovery Code")} *
            </label>
            <input
              type="text"
              required
              value={recoveryToken}
              onChange={(e: any) => setRecoveryToken(e.target.value)}
              disabled={loading}
              className="input-style w-full text-center text-sm font-mono tracking-widest tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t("New Password")} *
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e: any) => setNewPassword(e.target.value)}
                disabled={loading}
                className="input-style w-full pr-12 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-fg-subtle hover:text-fg cursor-pointer select-none"
              >
                {showNewPassword ? t('Hide') : t('Show')}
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
                value={confirmPassword}
                onChange={(e: any) => setConfirmPassword(e.target.value)}
                disabled={loading}
                className="input-style w-full pr-12 text-xs"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-fg-subtle hover:text-fg cursor-pointer select-none"
              >
                {showConfirmPassword ? t('Hide') : t('Show')}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {loading ? t('Updating...') : t('Reset Password')}
          </button>

          <button
            type="button"
            onClick={() => {
              setStep(1);
              setRecoveryToken('');
            }}
            disabled={loading}
            className="w-full text-center text-xs text-fg-muted hover:text-fg hover:underline cursor-pointer"
          >
            {t("Resend Code")}
          </button>
        </form>
      )}

      <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-fg-muted">
        <Link href={tenantUrl('/auth/access/teacher/login')} className="hover:underline text-primary">
          {t("Back to Login")}
        </Link>
      </div>
    </div>
  );
}

export default function TeacherRecoveryPage() {
  return (
    <div className="w-full min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border p-5">
        <Suspense
          fallback={
            <div className="py-8 flex justify-center items-center">
              <div className="loader loader-md" />
            </div>
          }
        >
          <TeacherRecoveryInner />
        </Suspense>
      </div>
    </div>
  );
}
