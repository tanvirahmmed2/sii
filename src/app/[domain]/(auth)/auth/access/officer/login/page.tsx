'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
import { authFetch } from 'src/app/[domain]/(auth)/auth/api';
export default function OfficerLoginPage() {
  const { t } = useTranslation('common');
    const router = useRouter();
    const { website, getApiEndpoint, tenantUrl } = useTenantWebsite();
    const [step, setStep] = useState<any>('credentials');
    const [email, setEmail] = useState<any>('');
    const [password, setPassword] = useState<any>('');
    const [otpCode, setOtpCode] = useState<any>('');
    const [loading, setLoading] = useState<any>(false);
    const handleCredentialsSubmit = async (e: any) => {
        e.preventDefault();
        if (!email.trim() || !password) {
            toast.error('Officer email and password are required.');
            return;
        }
        setLoading(true);
        try {
            const response = await authFetch(getApiEndpoint, 'officer/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email.trim(), password }),
            });
            const data = await response.json();
            if (!response.ok || data.success === false) {
                throw new Error(data.error || data.message || 'Failed to authenticate officer.');
            }
            if (data.requires2FA || data.payload?.requires2FA) {
                toast.success(data.message || 'Two-factor authentication code sent to your email.');
                setStep('2fa');
            }
            else {
                toast.success(data.message || 'Welcome back! Logged in successfully.');
                router.refresh();
                router.push(tenantUrl('/officer'));
            }
        }
        catch (err: any) {
            toast.error(err.message);
        }
        finally {
            setLoading(false);
        }
    };
    const handleOtpSubmit = async (e: any) => {
        e.preventDefault();
        if (!otpCode || otpCode.trim().length !== 6) {
            toast.error('Please enter the 6-digit security code.');
            return;
        }
        setLoading(true);
        try {
            const response = await authFetch(getApiEndpoint, 'officer/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email.trim(), password, code: otpCode.trim() }),
            });
            const data = await response.json();
            if (!response.ok || data.success === false || data.requires2FA) {
                throw new Error(data.error || data.message || 'Security code verification failed.');
            }
            toast.success('Two-factor verification successful.');
            router.refresh();
            router.push(tenantUrl('/officer'));
        }
        catch (err: any) {
            toast.error(err.message);
        }
        finally {
            setLoading(false);
        }
    };
    return (<div className="w-full min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border p-5 space-y-4">
        <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
          {step === '2fa' ? t("Verify Code") : t("Login")}
        </h1>

        {step === '2fa' ? (<form onSubmit={handleOtpSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("6-Digit Code")} ({email}) *</label>
              <input type="text" required maxLength={6} value={otpCode} onChange={(e: any) => setOtpCode(e.target.value)} className="input-style w-full text-center text-base tracking-widest font-mono tabular-nums"/>
            </div>

            <button type="submit" disabled={loading} className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50">
              {loading ? t('Verifying...') : t('Verify')}
            </button>

            <button type="button" onClick={() => setStep('credentials')} className="w-full text-center text-xs text-fg-muted hover:text-fg hover:underline pt-1 cursor-pointer">
              {t("Back")}</button>
          </form>) : (<form onSubmit={handleCredentialsSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t("Email")} *</label>
              <input type="email" required value={email} onChange={(e: any) => setEmail(e.target.value)} className="input-style w-full text-xs"/>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-fg-muted">
                  {t("Password")} *</label>
                <Link href={tenantUrl('/auth/access/officer/forget-password')} className="text-xs text-primary hover:underline">
                  {t("Forgot password?")}</Link>
              </div>
              <input type="password" required value={password} onChange={(e: any) => setPassword(e.target.value)} className="input-style w-full text-xs"/>
            </div>

            <button type="submit" disabled={loading} className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50">
              {loading ? t('Signing in...') : t('Sign In')}
            </button>
          </form>)}

        <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-fg-muted">
          <Link href={tenantUrl('/auth/access')} className="hover:text-fg hover:underline">
            {t("Back")}
          </Link>
          <Link href={tenantUrl('/auth/access/officer/verify')} className="text-primary hover:underline">
            {t("Verify Account")}
          </Link>
        </div>
      </div>
    </div>);
}
