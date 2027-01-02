'use client';
import { useState, useEffect, useContext, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import CreatorAuthLayout from 'src/component/marketing/creator/CreatorAuthLayout';
import LoadingScreen from 'src/component/common/LoadingScreen';
import { Context } from 'src/component/helper/Context';
import useTranslation from 'next-translate/useTranslation';
import { creatorFetch } from 'src/app/(creator)/creator/api';

function CreatorVerifyContent() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get('token') || searchParams.get('code') || '';
  const emailParam = searchParams.get('email') || '';
  const { setCreator, fetchCurrentUser } = useContext<any>(Context) || {};

  const [emailInput, setEmailInput] = useState<any>(emailParam);
  const [codeInput, setCodeInput] = useState<any>(tokenParam);
  const [channel, setChannel] = useState<any>('email');
  const [loading, setLoading] = useState<any>(false);
  const [success, setSuccess] = useState<any>(false);
  const [creatorId, setCreatorId] = useState<any>(null);
  const [alreadyVerified, setAlreadyVerified] = useState<any>(false);
  const [error, setError] = useState<any>('');
  const [resending, setResending] = useState<any>(false);
  const [resendMsg, setResendMsg] = useState<any>('');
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
          if (typeof setCreator === 'function') {
            setCreator(data.creator);
          }
          if (typeof fetchCurrentUser === 'function') {
            fetchCurrentUser();
          }
          router.replace(`/creator/${data.creator.id}`);
        }
      } catch {}
    }
    checkLoggedIn();
    return () => {
      ignore = true;
    };
  }, [router, setCreator, fetchCurrentUser]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev: any) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleManualVerify = async (e: any) => {
    e.preventDefault();
    if (!emailInput || !codeInput) {
      setError('Please provide both your identifier and 6-digit code.');
      return;
    }
    setLoading(true);
    setError('');
    setResendMsg('');
    try {
      const { data } = await creatorFetch('auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify',
          code: codeInput.trim(),
          email: emailInput.trim().toLowerCase(),
        }),
      });
      if (data?.success) {
        setSuccess(true);
        if (data.creator) {
          if (typeof setCreator === 'function') {
            setCreator(data.creator);
          }
          if (typeof fetchCurrentUser === 'function') {
            fetchCurrentUser();
          }
          if (data.creator.id) {
            setCreatorId(data.creator.id);
            setTimeout(() => {
              router.push(`/creator/${data.creator.id}`);
            }, 1200);
          }
        }
        if (data.alreadyVerified) {
          setAlreadyVerified(true);
        }
      } else {
        setError(data?.error || 'Invalid or expired verification code.');
      }
    } catch {
      setError('Network error during verification. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async (targetChannel: any = channel) => {
    if (cooldown > 0 && targetChannel === channel && resendMsg) return;
    const targetIdentifier = emailInput || emailParam;
    if (!targetIdentifier) {
      setError(
        'Please enter your email address or phone number to receive a new code.'
      );
      return;
    }
    setResending(true);
    setResendMsg('');
    setError('');
    try {
      const { data } = await creatorFetch('auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'resend_verification',
          email: targetIdentifier.trim().toLowerCase(),
          channel: targetChannel,
        }),
      });
      if (data?.success) {
        setChannel('email');
        setResendMsg(
          data.message ||
            'A new 6-digit verification code and link has been sent via email.'
        );
        setCooldown(60);
      } else {
        setError(data?.error || 'Failed to resend verification code.');
      }
    } catch {
      setError('Server error while requesting new code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <CreatorAuthLayout>
      <div className="w-full bg-surface border border-border p-5 space-y-4 text-xs text-fg">
        {success ? (
          <div className="space-y-3 text-center py-2">
            <h1 className="text-sm font-bold text-fg">
              {alreadyVerified ? t('Already Verified') : t('Verified')}
            </h1>
            {creatorId ? (
              <Link
                href={`/creator/${creatorId}`}
                className="magic-btn-primary w-full inline-block py-2 text-xs"
              >
                {t('Continue')}
              </Link>
            ) : (
              <Link
                href="/creator/login"
                className="magic-btn-primary w-full inline-block py-2 text-xs"
              >
                {t('Login')}
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
              {t('Verify Account')}
            </h1>

            {resendMsg && (
              <div className="p-2.5 bg-secondary-soft border border-secondary-border text-secondary text-xs">
                {resendMsg}
              </div>
            )}

            {error && (
              <div className="p-2.5 bg-primary-soft border border-primary-border text-primary text-xs">
                {error}
              </div>
            )}

            <form onSubmit={handleManualVerify} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-fg-muted mb-1">
                  {t('Email or Phone')} *
                </label>
                <input
                  type="text"
                  required
                  value={emailInput}
                  onChange={(e: any) => setEmailInput(e.target.value)}
                  className="input-style w-full text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-fg-muted mb-1">
                  {t('6-Digit Code')} *
                </label>
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={codeInput}
                  onChange={(e: any) => setCodeInput(e.target.value.replace(/\D/g, ''))}
                  className="input-style w-full text-center tracking-widest font-mono text-base"
                />
              </div>

              <button
                type="submit"
                disabled={loading || codeInput.length < 6}
                className="magic-btn-primary w-full py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {loading ? t('Verifying...') : t('Verify')}
              </button>
            </form>

            <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
              <Link href="/creator/login" className="text-fg-muted hover:text-fg hover:underline">
                {t('Back to Login')}
              </Link>
              <button
                type="button"
                disabled={resending || cooldown > 0}
                onClick={() => handleResend('email')}
                className="text-primary hover:underline disabled:opacity-50 cursor-pointer"
              >
                {cooldown > 0 ? `${cooldown}s` : t('Resend')}
              </button>
            </div>
          </div>
        )}
      </div>
    </CreatorAuthLayout>
  );
}

export default function CreatorVerifyPage() {
  return (
    <Suspense
      fallback={<LoadingScreen fullScreen={true} label="Loading verification..." />}
    >
      <CreatorVerifyContent />
    </Suspense>
  );
}
