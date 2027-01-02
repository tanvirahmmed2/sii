'use client';
import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import CreatorAuthLayout from 'src/component/marketing/creator/CreatorAuthLayout';
import LoadingScreen from 'src/component/common/LoadingScreen';
import useTranslation from 'next-translate/useTranslation';
import { creatorFetch } from 'src/app/(creator)/creator/api';

function CreatorRecoveryForm() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlToken = searchParams.get('token') || searchParams.get('code') || '';
  const urlEmail = searchParams.get('email') || '';

  const [step, setStep] = useState<any>(urlToken ? 2 : 1);
  const [identifier, setIdentifier] = useState<any>(urlEmail);
  const [channel, setChannel] = useState<any>('email');
  const [code, setCode] = useState<any>(urlToken);
  const [newPassword, setNewPassword] = useState<any>('');
  const [confirmPassword, setConfirmPassword] = useState<any>('');
  const [showPassword, setShowPassword] = useState<any>(false);
  const [loading, setLoading] = useState<any>(false);
  const [error, setError] = useState<any>('');
  const [msg, setMsg] = useState<any>('');
  const [resending, setResending] = useState<any>(false);
  const [cooldown, setCooldown] = useState<any>(0);

  useEffect(() => {
    let ignore = false;
    async function checkLoggedIn() {
      try {
        const { data } = await creatorFetch('auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'me' }),
        });
        if (!ignore && data?.success && data.creator?.id) {
          router.replace(`/creator/${data.creator.id}`);
        }
      } catch { }
    }
    checkLoggedIn();
    return () => {
      ignore = true;
    };
  }, [router]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev: any) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    if (urlToken && urlEmail) {
      setStep(2);
      setCode(urlToken);
      setIdentifier(urlEmail);
    }
  }, [urlToken, urlEmail]);

  const handleRequestCode = async (e: any, customChannel: any = null) => {
    if (e && e.preventDefault) e.preventDefault();
    const activeChannel = customChannel || channel;
    if (cooldown > 0 && activeChannel === channel) return;
    if (!identifier.trim()) {
      setError('Email or phone number is required.');
      return;
    }
    setLoading(true);
    setError('');
    setMsg('');
    try {
      const { data } = await creatorFetch('auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'recover',
          identifier: identifier.trim(),
          channel: activeChannel,
        }),
      });
      if (data?.success) {
        setChannel(activeChannel);
        setStep(2);
        setMsg(data.message || 'A 6-digit reset code has been sent.');
        setCooldown(60);
      } else {
        setError(data?.error || 'Failed to send recovery code.');
      }
    } catch {
      setError('Server error while requesting recovery code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: any) => {
    e.preventDefault();
    if (!code || !newPassword) {
      setError('Please provide the recovery code and your new password.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await creatorFetch('auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset_password',
          identifier: identifier.trim(),
          code: code.trim(),
          newPassword,
        }),
      });
      if (data?.success) {
        setStep(3);
      } else {
        setError(data?.error || 'Failed to reset password. The code may have expired.');
      }
    } catch {
      setError('Server error while resetting password.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async (targetChannel: any = channel) => {
    if (cooldown > 0 && targetChannel === channel) return;
    setResending(true);
    setError('');
    try {
      const { data } = await creatorFetch('auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'recover',
          identifier: identifier.trim(),
          channel: targetChannel,
        }),
      });
      if (data?.success) {
        setChannel(targetChannel);
        setMsg(data.message || 'A new reset code has been sent.');
        setCooldown(60);
      } else {
        setError(data?.error || 'Failed to resend code.');
      }
    } catch {
      setError('Error resending code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="w-full bg-surface border border-border p-5 space-y-4 text-xs text-fg">
      <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
        {step === 1 ? t('Password Recovery') : step === 2 ? t('Reset Password') : t('Done')}
      </h1>

      {error && (
        <div className="p-2.5 bg-primary-soft border border-primary-border text-primary font-medium text-xs">
          {error}
        </div>
      )}

      {msg && (
        <div className="p-2.5 bg-secondary-soft border border-secondary-border text-secondary font-medium text-xs">
          {msg}
        </div>
      )}

      {step === 1 && (
        <form
          onSubmit={(e: any) => handleRequestCode(e, 'email')}
          autoComplete="off"
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t('Email or Phone')} *
            </label>
            <input
              type="text"
              name="creator_recovery_identifier"
              autoComplete="off"
              required
              value={identifier}
              onChange={(e: any) => setIdentifier(e.target.value)}
              className="input-style w-full text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={loading || cooldown > 0}
            className="magic-btn-primary w-full py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {loading ? t('Sending...') : cooldown > 0 ? `${cooldown}s` : t('Send Code')}
          </button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleResetPassword} autoComplete="off" className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t('Recovery Code')} *
            </label>
            <input
              type="text"
              name="creator_recovery_token"
              autoComplete="off"
              required
              maxLength={6}
              value={code}
              onChange={(e: any) => setCode(e.target.value.replace(/\D/g, ''))}
              className="input-style w-full text-center text-base tracking-widest font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t('New Password')} *
            </label>
            <div className="relative flex items-center">
              <input
                type={showPassword ? 'text' : 'password'}
                name="creator_recovery_new_password"
                autoComplete="new-password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e: any) => setNewPassword(e.target.value)}
                className="input-style w-full text-xs pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev: any) => !prev)}
                className="absolute right-2.5 text-[11px] font-medium text-fg-subtle hover:text-fg cursor-pointer"
              >
                {showPassword ? t('Hide') : t('Show')}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t('Confirm Password')} *
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              name="creator_recovery_confirm_password"
              autoComplete="new-password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e: any) => setConfirmPassword(e.target.value)}
              className="input-style w-full text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={loading || code.length < 6}
            className="magic-btn-primary w-full py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {loading ? t('Updating...') : t('Reset Password')}
          </button>

          <div className="flex items-center justify-between text-xs pt-2 border-t border-border">
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setChannel('email');
                setError('');
                setMsg('');
              }}
              className="text-fg-muted hover:text-fg hover:underline cursor-pointer"
            >
              {t('Back')}
            </button>
            <button
              type="button"
              disabled={resending || cooldown > 0}
              onClick={() => handleResend('email')}
              className="text-primary hover:underline disabled:opacity-50 cursor-pointer"
            >
              {resending ? t('Sending...') : cooldown > 0 ? `${cooldown}s` : t('Resend')}
            </button>
          </div>
        </form>
      )}

      {step === 3 && (
        <div className="py-3 text-center space-y-3">
          <p className="text-fg font-medium text-xs">
            {t('Password updated.')}
          </p>
          <Link
            href="/creator/login"
            className="magic-btn-primary inline-block py-2 px-5 text-xs"
          >
            {t('Login')}
          </Link>
        </div>
      )}

      <div className="pt-2 border-t border-border text-center text-xs">
        <Link href="/creator/login" className="text-primary hover:underline">
          {t('Back to Login')}
        </Link>
      </div>
    </div>
  );
}

export default function CreatorRecoveryPage() {
  return (
    <CreatorAuthLayout
      headline="Account Recovery"
      description="Reset your creator credentials securely via email verification code."
    >
      <Suspense
        fallback={
          <LoadingScreen fullScreen={false} size="sm" label="Loading recovery..." />
        }
      >
        <CreatorRecoveryForm />
      </Suspense>
    </CreatorAuthLayout>
  );
}
