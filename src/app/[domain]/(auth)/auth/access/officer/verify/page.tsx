'use client';
import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
import { authFetch } from 'src/app/[domain]/(auth)/auth/api';
function OfficerVerifyContent() {
  const { t } = useTranslation('common');
    const router = useRouter();
    const searchParams = useSearchParams();
    const tokenParam = searchParams.get('token');
    const { website, getApiEndpoint, tenantUrl } = useTenantWebsite();
    const [token, setToken] = useState<any>(tokenParam || '');
    const [validating, setValidating] = useState<any>(!!tokenParam);
    const [officerData, setOfficerData] = useState<any>(null);
    const [errorMsg, setErrorMsg] = useState<any>('');
    const [password, setPassword] = useState<any>('');
    const [confirmPassword, setConfirmPassword] = useState<any>('');
    const [phone, setPhone] = useState<any>('');
    const [address, setAddress] = useState<any>('');
    const [submitting, setSubmitting] = useState<any>(false);
    useEffect(() => {
        if (!tokenParam) {
            setValidating(false);
            return;
        }
        const validateToken = async () => {
            setValidating(true);
            setErrorMsg('');
            try {
                const res = await authFetch(getApiEndpoint, 'officer/verify', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ token: tokenParam.trim() }),
                });
                const data = await res.json();
                if (!res.ok) {
                    throw new Error(data.error || 'Verification link is invalid or expired.');
                }
                const officer = data.officer || data.payload?.officer;
                setOfficerData(officer);
                if (officer?.phone)
                    setPhone(officer.phone);
                if (officer?.address)
                    setAddress(officer.address);
            }
            catch (err: any) {
                setErrorMsg(err.message);
            }
            finally {
                setValidating(false);
            }
        };
        validateToken();
    }, [tokenParam, getApiEndpoint]);
    const handleManualTokenSubmit = async (e: any) => {
        e.preventDefault();
        if (!token.trim()) {
            toast.error('Please enter your invitation verification token.');
            return;
        }
        setValidating(true);
        setErrorMsg('');
        try {
            const res = await authFetch(getApiEndpoint, 'officer/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token: token.trim() }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Invalid verification token.');
            }
            const officer = data.officer || data.payload?.officer;
            setOfficerData(officer);
            if (officer?.phone)
                setPhone(officer.phone);
            if (officer?.address)
                setAddress(officer.address);
        }
        catch (err: any) {
            setErrorMsg(err.message);
            toast.error(err.message);
        }
        finally {
            setValidating(false);
        }
    };
    const handleSetupSubmit = async (e: any) => {
        e.preventDefault();
        if (!password || password.length < 6) {
            toast.error('Password must contain at least 6 characters.');
            return;
        }
        if (password !== confirmPassword) {
            toast.error('Passwords do not match.');
            return;
        }
        setSubmitting(true);
        try {
            const activeToken = tokenParam || token;
            const res = await authFetch(getApiEndpoint, 'officer/verify', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    token: activeToken.trim(),
                    password,
                    phone: phone.trim(),
                    address: address.trim(),
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || 'Failed to complete account setup.');
            }
            toast.success(data.message || 'Account verified and configured successfully!');
            router.refresh();
            router.push(tenantUrl('/officer'));
        }
        catch (err: any) {
            toast.error(err.message);
        }
        finally {
            setSubmitting(false);
        }
    };
    return (<div className="w-full min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border p-5 space-y-4">
        <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
          {t("Verify Account")}
        </h1>

        {validating ? (<div className="py-8 flex items-center justify-center">
            <div className="loader loader-md"/>
          </div>) : errorMsg ? (<div className="space-y-3">
            <div className="p-2.5 bg-primary-soft border border-primary-border text-xs text-primary">
              {errorMsg}
            </div>
            <div className="flex justify-between items-center text-xs">
              <Link href={tenantUrl('/auth/access/officer/login')} className="text-primary hover:underline">
                {t("Back to Login")}</Link>
              <button type="button" onClick={() => setErrorMsg('')} className="text-fg-muted hover:text-fg hover:underline cursor-pointer">
                {t("Enter token")}</button>
            </div>
          </div>) : !officerData ? (<form onSubmit={handleManualTokenSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("Verification Token")} *</label>
              <input type="text" required value={token} onChange={(e: any) => setToken(e.target.value)} className="input-style w-full text-xs font-mono"/>
            </div>
            <button type="submit" disabled={validating} className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50">
              {t("Verify")}</button>
          </form>) : (<form onSubmit={handleSetupSubmit} className="space-y-3">
            <div className="p-2.5 bg-bg-subtle border border-border text-xs space-y-0.5">
              <div className="font-bold text-fg">{officerData.name}</div>
              <div className="text-fg-muted font-mono text-[11px]">{officerData.email}</div>
            </div>

            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("Password")} *</label>
              <input type="password" required minLength={6} value={password} onChange={(e: any) => setPassword(e.target.value)} className="input-style w-full text-xs"/>
            </div>

            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("Confirm Password")} *</label>
              <input type="password" required minLength={6} value={confirmPassword} onChange={(e: any) => setConfirmPassword(e.target.value)} className="input-style w-full text-xs"/>
            </div>

            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("Phone")}</label>
              <input type="text" value={phone} onChange={(e: any) => setPhone(e.target.value)} className="input-style w-full text-xs font-mono"/>
            </div>

            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("Address")}</label>
              <input type="text" value={address} onChange={(e: any) => setAddress(e.target.value)} className="input-style w-full text-xs"/>
            </div>

            <button type="submit" disabled={submitting} className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50">
              {submitting ? t('Saving...') : t('Complete Setup')}
            </button>
          </form>)}

        <div className="border-t border-border pt-2 text-xs">
          <Link href={tenantUrl('/auth/access/officer/login')} className="text-primary hover:underline">
            {t("Back to Login")}</Link>
        </div>
      </div>
    </div>);
}
export default function OfficerVerifyPage() {
    return (<Suspense fallback={<div className="w-full min-h-[60vh] flex items-center justify-center">
          <div className="loader loader-md"/>
        </div>}>
      <OfficerVerifyContent />
    </Suspense>);
}
