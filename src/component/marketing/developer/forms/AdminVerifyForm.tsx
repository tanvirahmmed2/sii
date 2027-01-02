'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { SITE_NAME } from 'src/lib/constants/site';
import useTranslation from 'next-translate/useTranslation';
export default function AdminVerifyForm() {
  const { t } = useTranslation('common');
    const router = useRouter();
    const searchParams = useSearchParams();
    const initialEmail = searchParams.get('email') || '';
    const initialToken = searchParams.get('token') || '';
    const errorParam = searchParams.get('error') || '';
    const [identifier, setIdentifier] = useState<any>(initialEmail);
    const [readOnly, setReadOnly] = useState<any>(true);
    const [code, setCode] = useState<any>('');
    const [channel, setChannel] = useState<any>('email');
    const [autoVerifying, setAutoVerifying] = useState<any>(Boolean(initialToken));
    const [loading, setLoading] = useState<any>(false);
    const [resending, setResending] = useState<any>(false);
    const [error, setError] = useState<any>('');
    const [success, setSuccess] = useState<any>('');
    const [resendCooldown, setResendCooldown] = useState<any>(0);
    const autoVerifyAttempted = useRef<any>(false);
    useEffect(() => {
        if (errorParam === 'invalid_token') {
            setError('This verification link is invalid or has already been used.');
        }
        else if (errorParam === 'expired_token') {
            setError('This verification link has expired. Please request a new activation link.');
        }
        else if (errorParam === 'missing_token') {
            setError('No verification token was provided in the link.');
        }
    }, [errorParam]);
    useEffect(() => {
        if (resendCooldown <= 0)
            return;
        const timer = setInterval(() => {
            setResendCooldown((prev: any) => (prev > 1 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [resendCooldown]);
    useEffect(() => {
        if (initialToken && !autoVerifyAttempted.current) {
            autoVerifyAttempted.current = true;
            setAutoVerifying(true);
            setError('');
            setSuccess('');
            fetch('/api/developer/me/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token: initialToken, email: initialEmail || undefined }),
            })
                .then((res: any) => res.json())
                .then((data: any) => {
                if (data.success) {
                    setSuccess(data.message || 'Account verified successfully. Redirecting to login...');
                    setTimeout(() => {
                        router.push('/developer-auth/login?verified=true');
                    }, 1200);
                }
                else {
                    setError(data.error || 'Verification link is invalid or expired.');
                }
            })
                .catch((err: any) => {
                console.error('Auto verify error:', err);
                setError('Network or server error during automatic verification. Please try manual verification.');
            })
                .finally(() => {
                setAutoVerifying(false);
            });
        }
    }, [initialToken, initialEmail, router]);
    const handleVerify = async (e: any) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');
        try {
            const res = await fetch('/api/developer/me/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: identifier, token: code || initialToken }),
            });
            const data = await res.json();
            if (res.ok && data.success) {
                setSuccess(data.message || 'Account verified successfully. Redirecting to login...');
                setTimeout(() => {
                    router.push('/developer-auth/login?verified=true');
                }, 1200);
            }
            else {
                setError(data.error || 'Verification failed. Please check the code or link.');
            }
        }
        catch (err: any) {
            setError('Network or server error occurred. Please try again.');
        }
        finally {
            setLoading(false);
        }
    };
    const handleResend = async (targetChannel: any = channel) => {
        if (!identifier.trim()) {
            setError('Please enter your developer email or phone number to resend the code.');
            return;
        }
        setResending(true);
        setError('');
        setSuccess('');
        try {
            const res = await fetch('/api/developer/me/resend-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: identifier.trim(),
                    identifier: identifier.trim(),
                    channel: targetChannel,
                }),
            });
            const data = await res.json();
            if (res.ok && data.success) {
                setChannel('email');
                setSuccess(data.message || 'A new verification code and link was sent via email.');
                setResendCooldown(60);
            }
            else {
                setError(data.error || 'Failed to resend verification code.');
            }
        }
        catch (err: any) {
            setError('Network error resending verification code.');
        }
        finally {
            setResending(false);
        }
    };
    if (autoVerifying) {
        return (<div className="w-full bg-surface border border-border p-5 text-center text-xs text-fg-muted">
        {t("Verifying...")}
      </div>);
    }
    return (<div className="w-full bg-surface border border-border p-5 space-y-4">
      <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
        {t("Verify Account")}
      </h1>

      {error && (<div className="p-2.5 border border-primary-border bg-primary-soft text-primary text-xs">
          {error}
        </div>)}

      {success && (<div className="p-2.5 border border-secondary-border bg-secondary-soft text-secondary text-xs">
          {success}
        </div>)}

      <form onSubmit={handleVerify} autoComplete="off" className="space-y-3">
        <input type="text" name="decoy_username_prevent_autofill" tabIndex={-1} aria-hidden="true" autoComplete="username" className="sr-only opacity-0 absolute -z-50 pointer-events-none h-0 w-0"/>
        <div>
          <label className="block text-xs font-medium text-fg-muted mb-1">
            {t("Email or Phone")} *</label>
          <input type="text" name="dev_verify_identifier" autoComplete="off" required readOnly={readOnly} onFocus={() => setReadOnly(false)} onPointerDown={() => setReadOnly(false)} value={identifier} onChange={(e: any) => setIdentifier(e.target.value)} className="input-style w-full text-xs"/>
        </div>

        <div>
          <label className="block text-xs font-medium text-fg-muted mb-1">
            {t("Verification Code")} *</label>
          <input type="text" name="dev_verify_code" autoComplete="off" required readOnly={readOnly} onFocus={() => setReadOnly(false)} onPointerDown={() => setReadOnly(false)} value={code} onChange={(e: any) => setCode(e.target.value)} className="input-style w-full text-xs font-mono"/>
        </div>

        <button type="submit" disabled={loading || Boolean(success)} className="w-full magic-btn-primary py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer">
          {loading ? t('Verifying...') : t('Verify')}
        </button>
      </form>

      <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
        <Link href="/developer-auth/login" className="text-fg-muted hover:text-fg hover:underline">
          {t("Back to Login")}</Link>
        <button type="button" disabled={resending || resendCooldown > 0} onClick={() => handleResend('email')} className="text-primary hover:underline disabled:opacity-50 cursor-pointer">
          {resending ? t('Sending...') : resendCooldown > 0 ? `${resendCooldown}s` : t('Resend')}
        </button>
      </div>
    </div>);
}
