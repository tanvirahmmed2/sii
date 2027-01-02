'use client';

import React, { useContext, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import useTranslation from 'next-translate/useTranslation';
import LanguageSwitcher from 'src/component/common/LanguageSwitcher';
import { TenantWebsiteContext } from 'src/component/helper/WebsiteContext';
import { applicantFetch } from './api';

export default function ApplicantShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useTranslation('common');
  const { website, tenantUrl, getApiEndpoint, isDark, toggleTheme } = useContext<any>(TenantWebsiteContext);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [applicant, setApplicant] = useState<any>(null);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await applicantFetch(getApiEndpoint, 'applicant/auth');
        if (res.ok) {
          const data = await res.json();
          setApplicant(data.applicant || null);
        }
      } catch {}
    };
    loadProfile();
  }, [getApiEndpoint]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const res = await applicantFetch(getApiEndpoint, 'applicant/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
      if (res.ok) {
        toast.success('Signed out.');
        router.push(tenantUrl('/auth/applicant/login'));
      } else {
        toast.error('Logout error occurred.');
      }
    } catch {
      toast.error('Logout error occurred.');
    } finally {
      setLoggingOut(false);
    }
  };

  const links = [
    { label: 'Overview & Results', href: '/applicant' },
    { label: 'Admission Circulars', href: '/applicant/circulars' },
    { label: 'Fee Payments', href: '/applicant/payments' },
    { label: 'Admit Cards', href: '/applicant/admit-cards' },
    { label: 'Profile & Info', href: '/applicant/profile' },
  ];

  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [sidebarOpen]);

  return (
    <div data-panel-theme="classic" className="min-h-screen bg-bg-subtle text-fg flex flex-col">
      <nav className="fixed top-0 left-0 right-0 h-11 bg-surface border-b border-border flex items-center justify-between gap-2 px-3 z-40">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => setSidebarOpen((v) => !v)}
            className="inline-flex items-center justify-center h-7 px-2 text-xs font-medium border border-border bg-surface text-fg-muted hover:bg-surface-hover hover:text-fg md:hidden shrink-0 cursor-pointer"
          >
            {t("Menu")}</button>
          <Link href={tenantUrl('/applicant')} className="font-bold text-fg text-xs sm:text-[13px] flex items-center gap-2 min-w-0">
            <span className="truncate">{website?.name ? `${website.name} — Applicant Panel` : 'Applicant Panel'}</span>
          </Link>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <LanguageSwitcher scope="website" variant="compact" />
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center h-7 px-2 border border-border bg-surface-muted text-fg hover:bg-surface-hover text-xs font-medium cursor-pointer"
          >
            {isDark ? t('controls.light') : t('controls.dark')}
          </button>
          <Link
            href={tenantUrl('/applicant/profile')}
            className="inline-flex items-center h-7 px-2 border border-border bg-surface text-fg hover:bg-surface-hover text-xs font-medium max-w-[130px] truncate"
          >
            <span className="truncate">{applicant?.name || 'Profile'}</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center justify-center h-7 px-2 min-w-[64px] border border-secondary-border bg-secondary-soft text-secondary-dark dark:text-secondary-light hover:bg-secondary hover:text-light text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {loggingOut ? '...' : 'Sign Out'}
          </button>
        </div>
      </nav>

      <div className="flex pt-11 flex-1 min-h-[calc(100vh-2.75rem)]">
        {sidebarOpen && (
          <div
            className="fixed inset-0 top-11 bg-dark/50 z-30 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <aside
          className={`fixed md:sticky top-11 left-0 z-30 h-[calc(100dvh-2.75rem)] max-h-[calc(100dvh-2.75rem)] w-[200px] shrink-0 bg-surface border-r border-border flex flex-col justify-between overflow-hidden md:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 space-y-1">
            <p className="text-[10px] font-bold text-fg-subtle uppercase px-2 pt-1 pb-1 border-b border-border">
              {t("Applicant Panel")}
            </p>
            {links.map((item) => {
              const target = tenantUrl(item.href);
              const active = pathname === target || (item.href !== '/applicant' && pathname?.startsWith(target));
              return (
                <Link
                  key={item.href}
                  href={target}
                  onClick={() => setSidebarOpen(false)}
                  className={`block px-2 py-1.5 text-xs truncate ${
                    active
                      ? 'bg-primary text-light font-semibold'
                      : 'text-fg-muted hover:bg-surface-hover hover:text-fg font-medium'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-2 mt-2 border-t border-border space-y-0.5">
              <Link
                href={tenantUrl('/admission')}
                className="block px-2 py-1.5 text-xs text-fg-muted hover:bg-surface-hover hover:text-fg"
              >
                {t("Public Admission Page")}</Link>
              <Link
                href={tenantUrl('/auth/student/setup')}
                className="block px-2 py-1.5 text-xs text-primary font-semibold hover:bg-surface-hover"
              >
                {t("Student Account Setup")}{" →"}</Link>
            </div>
          </div>
        </aside>

        <main className="flex-1 min-w-0 p-4 w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
