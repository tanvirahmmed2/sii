'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
import { authFetch } from 'src/app/[domain]/(auth)/auth/api';

export default function ApplicantRegisterPage() {
  const { t } = useTranslation('common');
  const router = useRouter();
  const { website, getApiEndpoint, tenantUrl } = useTenantWebsite();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim()) {
      toast.error('Full name, email, and mobile number are required.');
      return;
    }
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authFetch(getApiEndpoint, 'applicant/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.requiresVerification) {
          toast.error(data.error || 'Please verify your email.');
          router.push(tenantUrl(`/auth/applicant/verify?email=${encodeURIComponent(email.trim().toLowerCase())}`));
          return;
        }
        throw new Error(data.error || 'Registration failed.');
      }
      toast.success(data.message || 'Verification code sent to your email.');
      router.push(tenantUrl(`/auth/applicant/verify?email=${encodeURIComponent(data.email || email.trim().toLowerCase())}`));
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
          {t("Register")}
        </h1>

        <form onSubmit={handleRegister} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t("Full Name")} *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-style w-full text-xs"
            />
          </div>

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
              {t("Phone")} *
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-style w-full text-xs font-mono"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-fg-muted">
                {t("Password")} *
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="text-[11px] text-primary hover:underline cursor-pointer"
              >
                {showPassword ? t('Hide') : t('Show')}
              </button>
            </div>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-style w-full text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">
              {t("Confirm Password")} *
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="input-style w-full text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full magic-btn-primary py-2 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {loading ? t('Creating...') : t('Register')}
          </button>
        </form>

        <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-fg-muted">
          <Link href={tenantUrl('/auth/applicant/login')} className="text-primary hover:underline">
            {t("Login")}
          </Link>
          <Link href={tenantUrl('/auth/applicant/verify')} className="hover:text-fg hover:underline">
            {t("Verify Code")}
          </Link>
        </div>
      </div>
    </div>
  );
}
