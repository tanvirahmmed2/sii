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
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const emailParam = searchParams.get('email');
    const codeParam = searchParams.get('code');
    if (emailParam) setEmail(emailParam);
    if (codeParam) {
      setCode(codeParam);
      setStep('reset');
    }
  }, [searchParams]);

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Please enter your registered email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await authFetch(getApiEndpoint, 'applicant/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'recover', email: email.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Could not send recovery code.');
      toast.success(data.message || 'Recovery code sent to your email.');
      setStep('reset');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !code.trim() || newPassword.length < 8) {
      toast.error('Enter the 6-digit code and a new password (min 8 characters).');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Password and confirmation do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await authFetch(getApiEndpoint, 'applicant/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset_password',
          email: email.trim().toLowerCase(),
          code: code.trim(),
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Password reset failed.');
      toast.success(data.message || 'Password updated successfully!');
      router.push(tenantUrl('/auth/applicant/login'));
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
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("Email")} *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
          <form onSubmit={handleReset} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("Email")} *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-style w-full text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("Recovery Code")} *
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="input-style w-full text-center font-mono tracking-widest text-base tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("New Password")} *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-style w-full text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("Confirm Password")} *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-style w-full text-xs"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep('request')}
                className="magic-btn-secondary py-2 px-3 text-xs cursor-pointer"
              >
                {t("Back")}
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {loading ? t('Updating...') : t('Reset Password')}
              </button>
            </div>
          </form>
        )}

        <div className="pt-2 border-t border-border text-xs">
          <Link href={tenantUrl('/auth/applicant/login')} className="text-primary hover:underline">
            {t("Back to Login")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ApplicantRecoveryPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="loader loader-sm" />
        </div>
      }
    >
      <RecoveryForm />
    </Suspense>
  );
}
