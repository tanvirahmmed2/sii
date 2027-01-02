'use client';

import React, { useContext, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { toast } from 'react-hot-toast';
import useTranslation from 'next-translate/useTranslation';
import LanguageSwitcher from 'src/component/common/LanguageSwitcher';
import { TenantWebsiteContext } from 'src/component/helper/WebsiteContext';
import { learnerFetch } from 'src/app/[domain]/(learner)/learner/api';

let sharedLearnerMeInFlight: Promise<any> | null = null;
let sharedLearnerMeKey = '';

export default function LearnerShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useTranslation('common');
  const { website, tenantUrl, getApiEndpoint, isDark, toggleTheme } = useContext<any>(TenantWebsiteContext);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [learner, setLearner] = useState<any>(null);

  useEffect(() => {
    const controller = new AbortController();
    const url = getApiEndpoint('learner/me');
    const loadProfile = async () => {
      try {
        if (!sharedLearnerMeInFlight || sharedLearnerMeKey !== url) {
          sharedLearnerMeKey = url;
          sharedLearnerMeInFlight = learnerFetch(getApiEndpoint, 'learner/me')
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
            .finally(() => {
              if (sharedLearnerMeKey === url) sharedLearnerMeInFlight = null;
            });
        }
        const data = await sharedLearnerMeInFlight;
        if (!controller.signal.aborted && data?.learner) {
          setLearner(data.learner);
        }
      } catch { }
    };
    loadProfile();
    return () => controller.abort();
  }, [getApiEndpoint]);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      const res = await learnerFetch(getApiEndpoint, 'learner/logout', { method: 'POST' });
      if (res.ok) {
        toast.success('Signed out.');
        router.push(tenantUrl('/auth/learner/login'));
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
    { label: 'My Courses', href: '/learner' },
    { label: 'Learner Card', href: '/learner/card' },
    { label: 'Payments', href: '/learner/payments' },
    { label: 'Discussions', href: '/learner/course-chat' },
    { label: 'Browse Courses', href: '/courses' },
    { label: 'Profile', href: '/learner/profile' },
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
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="inline-flex items-center justify-center h-7 px-2 text-xs font-medium border border-border bg-surface text-fg-muted hover:bg-surface-hover hover:text-fg md:hidden shrink-0 cursor-pointer"
          >
            {t("Menu")}</button>
          <Link href={tenantUrl('/learner')} className="font-bold text-fg text-xs sm:text-[13px] flex items-center gap-2 min-w-0">
            <span className="truncate">{website?.name ? `${website.name} — Learner Panel` : 'Learner Panel'}</span>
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
            href={tenantUrl('/learner/profile')}
            className="inline-flex items-center h-7 px-2 border border-border bg-surface text-fg hover:bg-surface-hover text-xs font-medium max-w-[130px] truncate"
          >
            <span className="truncate">{learner?.name || 'Profile'}</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center justify-center h-7 px-2 min-w-[64px] border border-secondary-border bg-secondary-soft text-secondary-dark dark:text-secondary-light hover:bg-secondary hover:text-light text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            {loggingOut ? <div className="loader loader-sm" /> : 'Sign Out'}
          </button>
        </div>
      </nav>

      <div className="flex flex-1 pt-11 min-h-[calc(100vh-2.75rem)]">
        {sidebarOpen && (
          <div
            className="fixed inset-0 top-11 bg-dark/50 z-30 md:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}
        <aside
          className={`fixed md:sticky top-11 left-0 z-30 h-[calc(100dvh-2.75rem)] max-h-[calc(100dvh-2.75rem)] w-[200px] shrink-0 bg-surface border-r border-border flex flex-col justify-between overflow-hidden md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
        >
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 space-y-1">
            <p className="text-[10px] font-bold text-fg-subtle uppercase px-2 pt-1 pb-1 border-b border-border">
              {t("Course Learner")}</p>
            <nav className="flex flex-col">
              {links.map((l) => {
                const target = tenantUrl(l.href);
                const isRoot = l.href === '/learner';
                const active = isRoot
                  ? pathname === target || pathname === l.href || pathname.startsWith(`${target}/courses/`)
                  : pathname === target || pathname === l.href || pathname.startsWith(`${target}/`);
                return (
                  <Link
                    key={l.href}
                    href={target}
                    onClick={() => setSidebarOpen(false)}
                    className={`px-2 py-1.5 text-xs block truncate ${active
                        ? 'bg-primary text-light font-semibold'
                        : 'text-fg-muted hover:bg-surface-hover hover:text-fg font-medium'
                      }`}
                  >
                    {l.label}
                  </Link>
                );
              })}
            </nav>
            {learner?.enrollment_uid && (
              <div className="mt-3 p-2 bg-surface-muted border border-border text-[11px] space-y-0.5">
                <p className="text-fg-subtle uppercase font-bold text-[10px]">{t("Learner ID")}</p>
                <p className="font-mono font-bold text-fg tabular-nums">{learner.enrollment_uid}</p>
              </div>
            )}
          </div>
        </aside>
        <main className="flex-1 w-full min-w-0 p-4">{children}</main>
      </div>
    </div>
  );
}
