'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
import { authFetch } from 'src/app/[domain]/(auth)/auth/api';

function VerifyForm() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { website, getApiEndpoint, tenantUrl } = useTenantWebsite();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    const emailParam = searchParams.get('email');
    const codeParam = searchParams.get('code');
    if (emailParam) setEmail(emailParam);
    if (codeParam) setCode(codeParam);
  }, [searchParams]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !code.trim()) {
      toast.error('Email address and 6-digit verification code are required.');
      return;
    }
    setLoading(true);
    try {
      const res = await authFetch(getApiEndpoint, 'applicant/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify',
          email: email.trim().toLowerCase(),
          code: code.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Verification failed.');
      }
      toast.success(data.message || 'Email verified!');
      router.push(tenantUrl('/applicant'));
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email.trim()) {
      toast.error('Enter your registered email first.');
      return;
    }
    setResending(true);
    try {
      const res = await authFetch(getApiEndpoint, 'applicant/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'resend_code',
          email: email.trim().toLowerCase(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Could not resend verification code.');
      }
      toast.success(data.message || 'Verification code sent.');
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
          {t("Verify Email")}
        </h1>

        <form onSubmit={handleVerify} className="space-y-3">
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
              {t("Verification Code")} *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="input-style w-full text-center font-mono tracking-widest text-base tabular-nums"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {loading ? t('Verifying...') : t('Verify')}
          </button>
        </form>

        <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-fg-muted">
          <button
            type="button"
            disabled={resending}
            onClick={handleResend}
            className="text-primary hover:underline cursor-pointer disabled:opacity-50"
          >
            {resending ? t('Sending...') : t('Resend Code')}
          </button>
          <Link href={tenantUrl('/auth/applicant/login')} className="hover:text-fg hover:underline">
            {t("Back to Login")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ApplicantVerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="loader loader-sm" />
        </div>
      }
    >
      <VerifyForm />
    </Suspense>
  );
}
