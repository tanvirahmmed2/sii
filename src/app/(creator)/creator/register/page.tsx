'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import CreatorAuthLayout from 'src/component/marketing/creator/CreatorAuthLayout';
import useTranslation from 'next-translate/useTranslation';
import { creatorFetch } from 'src/app/(creator)/creator/api';

export default function CreatorRegisterPage() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const [mountedTime] = useState<any>(() => Date.now());
  const [botTrap, setBotTrap] = useState<any>('');
  const [name, setName] = useState<any>('');
  const [email, setEmail] = useState<any>('');
  const [password, setPassword] = useState<any>('');
  const [readOnly, setReadOnly] = useState<any>(true);
  const [showPassword, setShowPassword] = useState<any>(false);
  const [phone, setPhone] = useState<any>('');
  const [loading, setLoading] = useState<any>(false);
  const [error, setError] = useState<any>('');
  const [registered, setRegistered] = useState<any>(false);
  const [registeredEmail, setRegisteredEmail] = useState<any>('');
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
          router.replace(`/creator/${data.creator.id}`);
        }
      } catch {}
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

  const handleRegister = async (e: any) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    if (!name.trim() || !email.trim() || !phone.trim() || !password) {
      setError('Please fill in all required fields.');
      setLoading(false);
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      setLoading(false);
      return;
    }
    try {
      const cleanEmail = email.trim().toLowerCase();
      const { data } = await creatorFetch('auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          creatorData: {
            name: name.trim(),
            email: cleanEmail,
            password,
            phone: phone.trim(),
            bot_trap: botTrap,
            reg_timestamp: mountedTime,
          },
        }),
      });
      if (data?.success && data.creator) {
        setRegistered(true);
        setRegisteredEmail(cleanEmail);
        setCooldown(60);
        router.push(`/creator/verify?email=${encodeURIComponent(cleanEmail)}`);
      } else {
        setError(data?.error || 'Registration failed. Please check your details.');
      }
    } catch {
      setError('Server error during registration. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!registeredEmail || cooldown > 0) return;
    setResending(true);
    setResendMsg('');
    setError('');
    try {
      const { data } = await creatorFetch('auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'resend_verification',
          email: registeredEmail,
        }),
      });
      if (data?.success) {
        setResendMsg('Verification code resent. Check your inbox.');
        setCooldown(60);
      } else {
        setError(data?.error || 'Failed to resend code.');
      }
    } catch {
      setError('Error resending verification code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <CreatorAuthLayout>
      <div className="w-full bg-surface border border-border p-5 space-y-4 text-xs text-fg">
        <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
          {t('Register')}
        </h1>

        {error && (
          <div className="p-2.5 bg-primary-soft border border-primary-border text-primary font-medium text-xs space-y-1">
            <div>{error}</div>
            {(error.toLowerCase().includes('already exists') ||
              error.toLowerCase().includes('log in')) && (
              <Link
                href="/creator/login"
                className="font-semibold text-primary underline text-xs inline-block"
              >
                {t('Login')}
              </Link>
            )}
          </div>
        )}

        {resendMsg && (
          <div className="p-2.5 bg-secondary-soft border border-secondary-border text-secondary font-medium text-xs">
            {resendMsg}
          </div>
        )}

        {registered ? (
          <div className="flex gap-2">
            <Link
              href={`/creator/verify?email=${encodeURIComponent(registeredEmail)}`}
              className="magic-btn-primary flex-1 py-2 text-center text-xs"
            >
              {t('Verify')}
            </Link>
            <button
              type="button"
              disabled={resending || cooldown > 0}
              onClick={handleResend}
              className="magic-btn-secondary px-3 py-2 text-xs cursor-pointer disabled:opacity-50"
            >
              {resending ? t('Sending...') : cooldown > 0 ? `${cooldown}s` : t('Resend')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleRegister} autoComplete="off" className="space-y-3">
            <input
              type="text"
              name="bot_trap"
              tabIndex={-1}
              aria-hidden="true"
              value={botTrap}
              onChange={(e: any) => setBotTrap(e.target.value)}
              className="sr-only opacity-0 absolute -z-50 pointer-events-none h-0 w-0"
              style={{ display: 'none' }}
            />
            <input
              type="text"
              name="decoy_username_prevent_autofill"
              tabIndex={-1}
              aria-hidden="true"
              autoComplete="username"
              className="sr-only opacity-0 absolute -z-50 pointer-events-none h-0 w-0"
            />
            <input
              type="password"
              name="decoy_password_prevent_autofill"
              tabIndex={-1}
              aria-hidden="true"
              autoComplete="current-password"
              className="sr-only opacity-0 absolute -z-50 pointer-events-none h-0 w-0"
            />
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t('Full Name')} *
              </label>
              <input
                type="text"
                name="creator_full_name"
                autoComplete="off"
                required
                readOnly={readOnly}
                onFocus={() => setReadOnly(false)}
                onPointerDown={() => setReadOnly(false)}
                value={name}
                onChange={(e: any) => setName(e.target.value)}
                className="input-style w-full text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t('Email')} *
              </label>
              <input
                type="email"
                name="creator_reg_email"
                autoComplete="off"
                required
                readOnly={readOnly}
                onFocus={() => setReadOnly(false)}
                onPointerDown={() => setReadOnly(false)}
                value={email}
                onChange={(e: any) => setEmail(e.target.value)}
                className="input-style w-full text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">
                {t('Password')} *
              </label>
              <div className="relative flex items-center">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="creator_reg_password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  readOnly={readOnly}
                  onFocus={() => setReadOnly(false)}
                  onPointerDown={() => setReadOnly(false)}
                  value={password}
                  onChange={(e: any) => setPassword(e.target.value)}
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
                {t('Phone')} *
              </label>
              <input
                type="tel"
                name="creator_phone_number"
                autoComplete="off"
                required
                readOnly={readOnly}
                onFocus={() => setReadOnly(false)}
                onPointerDown={() => setReadOnly(false)}
                value={phone}
                onChange={(e: any) => setPhone(e.target.value)}
                className="input-style w-full text-xs font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="magic-btn-primary w-full py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {loading ? t('Creating...') : t('Register')}
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-border text-center text-xs">
          <Link href="/creator/login" className="text-primary hover:underline font-medium">
            {t('Login')}
          </Link>
        </div>
      </div>
    </CreatorAuthLayout>
  );
}
