'use client';
import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
import { authFetch } from 'src/app/[domain]/(auth)/auth/api';

function AdminVerifyInner() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const { getApiEndpoint, tenantUrl } = useTenantWebsite();

  const [status, setStatus] = useState<any>(() => (!token ? 'invalid' : 'loading'));
  const [errorMessage, setErrorMessage] = useState<any>(() =>
    !token ? 'No verification token found in URL. Please use the link from your email.' : ''
  );
  const [admin, setAdmin] = useState<any>(null);
  const [address, setAddress] = useState<any>('');
  const [password, setPassword] = useState<any>('');
  const [confirmPassword, setConfirmPassword] = useState<any>('');
  const [submitting, setSubmitting] = useState<any>(false);

  useEffect(() => {
    if (!token) return;
    const validateToken = async () => {
      try {
        const response = await authFetch(getApiEndpoint, 'admin-panel/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });
        const data = await response.json();
        if (response.status === 410) {
          setStatus('expired');
          setErrorMessage(data.error || 'Verification link has expired.');
          return;
        }
        if (response.status === 400 && data.error?.includes('already')) {
          setStatus('used');
          setErrorMessage(data.error || 'Account has already been configured.');
          return;
        }
        if (!response.ok) {
          setStatus('invalid');
          setErrorMessage(data.error || 'Invalid verification link.');
          return;
        }
        const s = data.paylod?.admin || data.payload?.admin || {};
        setAdmin(s);
        setStatus('valid');
      } catch {
        setStatus('invalid');
        setErrorMessage('An unexpected error occurred while validating your link.');
      }
    };
    validateToken();
  }, [token, getApiEndpoint]);

  const handleCompleteSetup = async (e: any) => {
    e.preventDefault();
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const response = await authFetch(getApiEndpoint, 'admin-panel/verify', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, address: address.trim(), password }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to complete account setup.');
      }
      setStatus('success');
      toast.success('Account setup complete! Redirecting to login...');
      setTimeout(() => router.push(tenantUrl('/auth/access/admin/login')), 2000);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="py-12 flex flex-col items-center justify-center gap-3">
        <div className="loader loader-md" />
        <span className="text-xs font-medium text-fg-muted">{t("Validating admin invitation...")}</span>
      </div>
    );
  }

  if (status === 'invalid' || status === 'expired' || status === 'used') {
    return (
      <div className="space-y-4 text-center py-6">
        <div className="p-3.5 bg-primary-soft border border-primary-border rounded-lg space-y-1.5">
          <h2 className="text-base font-semibold text-fg">
            {status === 'expired'
              ? 'Invitation Expired'
              : status === 'used'
              ? 'Account Already Configured'
              : 'Invalid Link'}
          </h2>
          <p className="text-xs text-fg-muted leading-relaxed max-w-sm mx-auto">
            {errorMessage}
          </p>
        </div>
        <div className="pt-2">
          {status === 'used' ? (
            <Link href={tenantUrl('/auth/access/admin/login')} className="magic-btn-primary text-xs font-semibold">
              {t("Go to Admin Login")}{" →"}
            </Link>
          ) : (
            <p className="text-xs text-fg-muted">
              {t("Please contact your campus administration to request a new invitation.")}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (status === 'success') {
    return (
      <div className="space-y-2 text-center py-4">
        <p className="text-xs font-semibold text-secondary">{t("Verified")}</p>
        <p className="text-xs text-fg-muted">{t("Redirecting to login...")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5 bg-bg-subtle p-2.5 border border-border text-xs">
        <div>
          <span className="text-[10px] text-fg-subtle uppercase block">{t("Name")}</span>
          <span className="font-semibold text-fg">{admin?.name}</span>
        </div>
        <div>
          <span className="text-[10px] text-fg-subtle uppercase block">{t("Email")}</span>
          <span className="font-semibold text-fg break-all">{admin?.email}</span>
        </div>
      </div>

      <form onSubmit={handleCompleteSetup} className="space-y-3 text-xs">
        <div>
          <label className="block text-xs font-medium text-fg-muted mb-1">
            {t("Address")} *
          </label>
          <textarea
            required
            rows={2}
            value={address}
            onChange={(e: any) => setAddress(e.target.value)}
            disabled={submitting}
            className="input-style w-full text-xs resize-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-fg-muted mb-1">
            {t("Password")} *
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e: any) => setPassword(e.target.value)}
            disabled={submitting}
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
            value={confirmPassword}
            onChange={(e: any) => setConfirmPassword(e.target.value)}
            disabled={submitting}
            className="input-style w-full text-xs"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
        >
          {submitting ? t('Saving...') : t('Complete Setup')}
        </button>
      </form>
    </div>
  );
}

export default function AdminVerifyPage() {
  const { t } = useTranslation('common');
  const { tenantUrl } = useTenantWebsite();

  return (
    <div className="w-full min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface border border-border p-5 space-y-4">
        <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
          {t("Verify Account")}
        </h1>

        <Suspense
          fallback={
            <div className="py-8 flex justify-center items-center">
              <div className="loader loader-md" />
            </div>
          }
        >
          <AdminVerifyInner />
        </Suspense>

        <div className="pt-2 border-t border-border text-xs">
          <Link href={tenantUrl('/auth/access/admin/login')} className="text-primary hover:underline">
            {t("Back to Login")}
          </Link>
        </div>
      </div>
    </div>
  );
}
