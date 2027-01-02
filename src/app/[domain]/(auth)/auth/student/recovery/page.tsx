'use client';
import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
import { authFetch } from 'src/app/[domain]/(auth)/auth/api';

function StudentRecoveryContent() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { website, getApiEndpoint, tenantUrl } = useTenantWebsite();
  const urlToken = searchParams.get('token') || '';
  const urlId = searchParams.get('identifier') || searchParams.get('email') || '';

  const [identifier, setIdentifier] = useState<any>(() => urlId);
  const [selectedChannel] = useState<any>('email');
  const [token, setToken] = useState<any>(() => urlToken);
  const [password, setPassword] = useState<any>('');
  const [confirmPassword, setConfirmPassword] = useState<any>('');
  const [showPassword, setShowPassword] = useState<any>(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState<any>(false);
  const [step, setStep] = useState<any>(() => (urlToken ? 2 : 1));
  const [loading, setLoading] = useState<any>(false);

  const handleRequestToken = async (e: any) => {
    e.preventDefault();
    if (!identifier.trim()) {
      toast.error('Registration number, email address, or phone number is required.');
      return;
    }
    setLoading(true);
    try {
      const response = await authFetch(getApiEndpoint, 'student/recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          channel: selectedChannel,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to dispatch recovery code.');
      }
      toast.success(data.message || 'Verification code dispatched successfully.');
      setStep(2);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: any) => {
    e.preventDefault();
    if (!token.trim() || !password || !confirmPassword) {
      toast.error('Verification code, new password, and confirmation are required.');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const response = await authFetch(getApiEndpoint, 'student/recovery', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: token.trim(),
          recovery_token: token.trim(),
          new_password: password,
          password,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to reset password.');
      }
      toast.success(data.message || 'Password reset successfully! Redirecting to login...');
      setTimeout(() => router.push(tenantUrl('/auth/student/login')), 1500);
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
          {step === 1 ? t("Password Recovery") : t("Reset Password")}
        </h1>

        {step === 1 ? (
          <form onSubmit={handleRequestToken} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("Registration No, Email, or Phone")} *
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
                {t("Verification Code")} *
              </label>
              <input
                type="text"
                required
                value={token}
                onChange={(e: any) => setToken(e.target.value)}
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
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e: any) => setPassword(e.target.value)}
                  disabled={loading}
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
                setToken('');
              }}
              disabled={loading}
              className="w-full text-center text-xs text-fg-muted hover:text-fg hover:underline cursor-pointer"
            >
              {t("Resend Code")}
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-border text-xs">
          <Link href={tenantUrl('/auth/student/login')} className="text-primary hover:underline">
            {t("Back to Login")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function StudentRecoveryPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 flex justify-center items-center">
          <div className="loader loader-md" />
        </div>
      }
    >
      <StudentRecoveryContent />
    </Suspense>
  );
}
