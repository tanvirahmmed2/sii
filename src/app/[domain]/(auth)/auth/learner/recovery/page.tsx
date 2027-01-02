'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
import { authFetch } from 'src/app/[domain]/(auth)/auth/api';

function RecoveryForm() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { website, getApiEndpoint, tenantUrl } = useTenantWebsite();

  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [identifier, setIdentifier] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const tokenParam = searchParams.get('token');
    const idParam = searchParams.get('identifier') || searchParams.get('email');
    if (idParam) {
      setIdentifier(idParam);
    }
    if (tokenParam) {
      setToken(tokenParam);
      setStep('reset');
    }
  }, [searchParams]);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      toast.error('Please enter your Email or Enrollment ID.');
      return;
    }
    setLoading(true);
    try {
      const res = await authFetch(getApiEndpoint, 'learner/recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: identifier.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to initiate recovery.');
      toast.success(data.message || 'Recovery code sent to your registered email.');
      setStep('reset');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      toast.error('Please enter your Email or Enrollment ID.');
      return;
    }
    if (!token.trim() || newPassword.length < 6) {
      toast.error('Enter the 6-digit recovery code and a new password (min 6 characters).');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await authFetch(getApiEndpoint, 'learner/recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          recovery_token: token.trim(),
          new_password: newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Password reset failed.');
      toast.success(data.message || 'Password updated! Sign in now.');
      router.push(tenantUrl('/auth/learner/login'));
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
          {step === 'request' ? t("Password Recovery") : t("Reset Password")}
        </h1>

        {step === 'request' ? (
          <form onSubmit={handleRequestCode} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-fg-muted block mb-1">
                {t("Email or Enrollment ID")} *
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="input-style w-full text-xs"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {loading ? t('Sending...') : t('Send Code')}
            </button>
            <button
              type="button"
              onClick={() => setStep('reset')}
              className="w-full text-center text-xs text-primary hover:underline cursor-pointer"
            >
              {t("Enter Code")}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-3">
            <div>
              <label className="text-xs font-medium text-fg-muted block mb-1">
                {t("Email or Enrollment ID")} *
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="input-style w-full text-xs"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-fg-muted block mb-1">
                {t("Recovery Code")} *
              </label>
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="input-style w-full text-center text-base font-mono tracking-widest tabular-nums"
                required
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-fg-muted block">
                  {t("New Password")} *
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="text-[11px] text-primary hover:underline cursor-pointer"
                >
                  {showPassword ? t('Hide') : t('Show')}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-style w-full text-xs"
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-fg-muted block mb-1">
                {t("Confirm Password")} *
              </label>
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-style w-full text-xs"
                required
              />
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
              onClick={() => setStep('request')}
              className="w-full text-center text-xs text-fg-muted hover:text-fg hover:underline cursor-pointer"
            >
              {t("Resend Code")}
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-border text-xs">
          <Link href={tenantUrl('/auth/learner/login')} className="text-primary hover:underline">
            {t("Back to Login")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LearnerRecoveryPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 flex justify-center">
          <div className="loader loader-md" />
        </div>
      }
    >
      <RecoveryForm />
    </Suspense>
  );
}
