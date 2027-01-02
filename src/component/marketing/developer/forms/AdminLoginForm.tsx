'use client';
import { useState, useEffect, useContext } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { SITE_NAME } from 'src/lib/constants/site';
import { Context } from 'src/component/helper/Context';
import useTranslation from 'next-translate/useTranslation';
export default function AdminLoginForm() {
  const { t } = useTranslation('common');
    const router = useRouter();
    const searchParams = useSearchParams();
    const context = useContext<any>(Context);
    const initialVerified = searchParams.get('verified') === 'true';
    const [identifier, setIdentifier] = useState<any>('');
    const [password, setPassword] = useState<any>('');
    const [twoFactorRequired, setTwoFactorRequired] = useState<any>(false);
    const [twoFactorChannel, setTwoFactorChannel] = useState<any>('email');
    const [twoFactorCode, setTwoFactorCode] = useState<any>('');
    const [cooldown, setCooldown] = useState<any>(0);
    const [readOnly, setReadOnly] = useState<any>(true);
    const [showPassword, setShowPassword] = useState<any>(false);
    const [loading, setLoading] = useState<any>(false);
    const [channelSwitching, setChannelSwitching] = useState<any>(false);
    const [error, setError] = useState<any>('');
    const [verifiedSuccess, setVerifiedSuccess] = useState<any>(initialVerified);
    const [unverifiedInfo, setUnverifiedInfo] = useState<any>(null);
    const [resending, setResending] = useState<any>(false);
    const [resendNotice, setResendNotice] = useState<any>('');
    useEffect(() => {
        setIdentifier('');
        setPassword('');
        if (initialVerified) {
            setVerifiedSuccess(true);
        }
    }, [initialVerified]);
    useEffect(() => {
        if (cooldown <= 0)
            return;
        const timer = setInterval(() => {
            setCooldown((prev: any) => (prev > 1 ? prev - 1 : 0));
        }, 1000);
        return () => clearInterval(timer);
    }, [cooldown]);
    const handleLogin = async (e: any, customChannel: any = null) => {
        if (e && e.preventDefault)
            e.preventDefault();
        setLoading(true);
        setError('');
        setUnverifiedInfo(null);
        setResendNotice('');
        try {
            const activeChannel = customChannel || twoFactorChannel;
            const payload: any = {
                identifier: identifier.trim(),
                password,
                channel: activeChannel,
            };
            if (twoFactorRequired) {
                payload.twoFactorCode = twoFactorCode.trim();
            }
            const res = await fetch('/api/developer/me/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (res.ok && data.success) {
                if (context?.fetchCurrentUser) {
                    await context.fetchCurrentUser();
                }
                router.push('/developer');
                router.refresh();
            }
            else if (data.twoFactorRequired || data.requires2FA) {
                setTwoFactorRequired(true);
                if (data.channel) {
                    setTwoFactorChannel(data.channel);
                }
                if (data.rateLimited) {
                    setError(data.message || data.error || 'Verification limit reached.');
                }
                else {
                    setCooldown(60);
                    setError('');
                    if (data.message) {
                        setResendNotice(data.message);
                    }
                }
            }
            else {
                if (data.unverified) {
                    setUnverifiedInfo({
                        email: data.email || identifier,
                        message: data.error || 'Your developer account has not been verified yet. Please check your email for the activation link.',
                    });
                }
                else {
                    setError(data.error || 'Authentication failed. Please check your credentials.');
                }
            }
        }
        catch (err: any) {
            setError('Network or server error occurred. Please try again.');
        }
        finally {
            setLoading(false);
            setChannelSwitching(false);
        }
    };
    const handleSelectChannel = async (targetChannel: any) => {
        if (cooldown > 0 && targetChannel === twoFactorChannel)
            return;
        setChannelSwitching(true);
        setTwoFactorCode('');
        setError('');
        setResendNotice('');
        await handleLogin(null, targetChannel);
    };
    const handleResendLink = async () => {
        const targetEmail = unverifiedInfo?.email || identifier;
        if (!targetEmail)
            return;
        setResending(true);
        setResendNotice('');
        try {
            const res = await fetch('/api/developer/me/resend-code', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: targetEmail, identifier: targetEmail }),
            });
            const data = await res.json();
            if (res.ok && data.success) {
                setResendNotice('A new verification activation link has been sent to your email.');
            }
            else {
                setError(data.error || 'Failed to resend verification link.');
            }
        }
        catch (err: any) {
            setError('Network error resending verification link.');
        }
        finally {
            setResending(false);
        }
    };
    const handleCancelTwoFactor = () => {
        setTwoFactorRequired(false);
        setTwoFactorCode('');
        setError('');
        setResendNotice('');
    };
    return (<div className="w-full bg-surface border border-border p-5 space-y-4">
      <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
        {twoFactorRequired ? t("Verify Code") : t("Login")}
      </h1>

      {verifiedSuccess && (<div className="p-2.5 border border-secondary-border bg-secondary-soft text-secondary text-xs">
          {t("Account verified.")}
        </div>)}

      {unverifiedInfo && (<div className="p-2.5 border border-primary-border bg-primary-soft text-primary text-xs space-y-2">
          <p>{unverifiedInfo.message}</p>

          {resendNotice ? (<p className="text-secondary font-medium">
              {resendNotice}
            </p>) : (<div className="flex items-center gap-3">
              <button type="button" onClick={handleResendLink} disabled={resending} className="magic-btn-primary text-xs py-1 px-2.5 disabled:opacity-50 cursor-pointer">
                {resending ? t('Sending...') : t('Resend')}
              </button>

              <Link href={`/developer-auth/verify?email=${encodeURIComponent(unverifiedInfo.email)}`} className="text-xs text-primary hover:underline font-medium">
                {t("Enter Code")}</Link>
            </div>)}
        </div>)}

      {error && !unverifiedInfo && (<div className="p-2.5 border border-primary-border bg-primary-soft text-primary text-xs">
          {error}
        </div>)}

      {resendNotice && twoFactorRequired && !error && (<div className="p-2.5 border border-secondary-border bg-secondary-soft text-secondary text-xs">
          {resendNotice}
        </div>)}

      {twoFactorRequired ? (<form onSubmit={handleLogin} autoComplete="off" className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t("6-Digit Code")} *</label>
            <input type="text" name="dev_2fa_code" autoComplete="one-time-code" required maxLength={6} value={twoFactorCode} onChange={(e: any) => setTwoFactorCode(e.target.value.replace(/\D/g, ''))} className="input-style w-full text-center text-base tracking-widest font-mono font-semibold tabular-nums"/>
          </div>

          <button type="submit" disabled={loading || twoFactorCode.length < 6} className="w-full magic-btn-primary py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer">
            {loading ? t('Verifying...') : t('Verify')}
          </button>

          <div className="flex items-center justify-between text-xs pt-2 border-t border-border">
            <button type="button" onClick={handleCancelTwoFactor} disabled={loading} className="text-fg-muted hover:text-fg hover:underline cursor-pointer">
              {t("Back")}</button>
            <button type="button" disabled={cooldown > 0 || channelSwitching || loading} onClick={() => handleSelectChannel('email')} className="text-primary hover:underline disabled:opacity-50 cursor-pointer">
              {cooldown > 0 ? `${cooldown}s` : t('Resend')}
            </button>
          </div>
        </form>) : (<form onSubmit={handleLogin} autoComplete="off" className="space-y-3">
          <input type="text" name="decoy_username_prevent_autofill" tabIndex={-1} aria-hidden="true" autoComplete="username" className="sr-only opacity-0 absolute -z-50 pointer-events-none h-0 w-0"/>
          <input type="password" name="decoy_password_prevent_autofill" tabIndex={-1} aria-hidden="true" autoComplete="current-password" className="sr-only opacity-0 absolute -z-50 pointer-events-none h-0 w-0"/>

          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t("Email or Phone")} *</label>
            <input type="text" name="dev_auth_identifier" autoComplete="off" required readOnly={readOnly} onFocus={() => setReadOnly(false)} onPointerDown={() => setReadOnly(false)} value={identifier} onChange={(e: any) => setIdentifier(e.target.value)} className="input-style w-full text-xs"/>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-fg-muted">
                {t("Password")} *</label>
              <Link href="/developer-auth/recovery" className="text-xs text-primary hover:underline">
                {t("Forgot password?")}</Link>
            </div>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'} name="dev_auth_secret" autoComplete="new-password" required readOnly={readOnly} onFocus={() => setReadOnly(false)} onPointerDown={() => setReadOnly(false)} value={password} onChange={(e: any) => setPassword(e.target.value)} className="input-style w-full text-xs pr-12"/>
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-fg-subtle hover:text-fg cursor-pointer">
                {showPassword ? t('Hide') : t('Show')}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="w-full magic-btn-primary py-2 text-xs font-semibold disabled:opacity-50 cursor-pointer">
            {loading ? t('Signing in...') : t('Sign In')}
          </button>
        </form>)}

      <div className="pt-2 border-t border-border text-center">
        <Link href="/" className="text-xs text-fg-muted hover:text-fg hover:underline">
          {t("Home")}</Link>
      </div>
    </div>);
}
