'use client';
import { useState, useContext } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Context } from 'src/component/helper/Context';
import useTranslation from 'next-translate/useTranslation';
import LanguageSwitcher from 'src/component/common/LanguageSwitcher';
import NotificationBellControl from 'src/component/common/NotificationBellControl';
import { creatorEndpoint, creatorFetch } from 'src/app/(creator)/creator/api';

export default function CreatorNavbar({
  creator,
  websites = [],
  activeSubscription = null,
  unreadUpdatesCount = 0,
  onToggleSidebar,
  onOpenCreateWebsite,
}: any) {
  const router = useRouter();
  const { setCreator, fetchCurrentUser } = useContext<any>(Context) || {};
  const { t } = useTranslation('common');
  const [profileDropdownOpen, setProfileDropdownOpen] = useState<any>(false);
  const [websiteDropdownOpen, setWebsiteDropdownOpen] = useState<any>(false);
  const creatorId = creator?.id;
  const primaryWebsite = websites[0] || null;

  const hasActiveSub = Boolean(
    activeSubscription &&
      (activeSubscription.is_active ??
        ['active', 'completed'].includes(String(activeSubscription.status || '').toLowerCase())) &&
      (!activeSubscription.current_period_end ||
        new Date(activeSubscription.current_period_end) > new Date()) &&
      (activeSubscription.websitesUsed ?? activeSubscription.websites_count ?? 0) <
        (activeSubscription.websitesAllowed ?? activeSubscription.max_websites ?? 1)
  );

  const handleLogout = async () => {
    try {
      await creatorFetch('', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
    } catch (_: any) {}
    if (typeof setCreator === 'function') {
      setCreator(null);
    }
    if (typeof fetchCurrentUser === 'function') {
      fetchCurrentUser();
    }
    router.push('/creator/login');
  };

  return (
    <nav className="fixed top-0 left-0 right-0 w-full flex flex-row items-center justify-between bg-surface px-3 h-11 z-40 border-b border-border text-xs">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="md:hidden inline-flex items-center justify-center h-7 px-2 border border-border bg-surface-muted text-fg text-xs font-medium cursor-pointer"
          aria-label={t('Toggle navigation menu')}
        >
          {t('Menu')}
        </button>

        <div className="flex items-center gap-2">
          <Link
            href={`/creator/${creatorId}`}
            className="text-xs sm:text-[13px] font-bold text-fg hover:text-primary"
          >
            {t('Creator Panel')}
          </Link>

          {websites.length > 0 && (
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setWebsiteDropdownOpen((p: any) => !p)}
                className="flex items-center gap-1.5 bg-surface-muted hover:bg-surface-hover border border-border px-2 h-7 text-xs text-fg font-medium cursor-pointer"
              >
                <span className="font-medium text-fg truncate max-w-[140px]">
                  {primaryWebsite?.subdomain}
                </span>
                <span className="text-fg-subtle text-[10px]">▼</span>
              </button>

              {websiteDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setWebsiteDropdownOpen(false)}
                  />
                  <div className="absolute left-0 mt-1 w-64 bg-surface border border-border p-2 z-50">
                    <div className="px-2 py-1 text-[10px] font-bold uppercase text-fg-subtle border-b border-border">
                      Websites ({websites.length})
                    </div>
                    <div className="max-h-56 overflow-y-auto divide-y divide-border py-1">
                      {websites.map((w: any) => (
                        <div
                          key={w.id}
                          className="flex items-center justify-between p-1.5 hover:bg-surface-hover"
                        >
                          <div className="min-w-0 pr-2">
                            <p className="text-xs font-medium text-fg truncate">{w.name}</p>
                            <p className="text-[10px] font-mono text-fg-muted truncate">
                              {w.subdomain}
                            </p>
                          </div>
                          <span
                            className={`text-[10px] ${
                              w.is_published ? 'magic-pill-secondary' : 'magic-pill'
                            }`}
                          >
                            {w.is_published ? 'Live' : 'Draft'}
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="pt-1.5 border-t border-border">
                      <Link
                        href={`/creator/${creatorId}/workspace`}
                        onClick={() => setWebsiteDropdownOpen(false)}
                        className="magic-btn-secondary w-full py-1 text-xs text-center block"
                      >
                        {t('Manage All Websites')}
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <LanguageSwitcher scope="platform" variant="compact" />
        {hasActiveSub ? (
          <button
            type="button"
            onClick={onOpenCreateWebsite}
            className="magic-btn-primary px-2 h-7 text-xs cursor-pointer"
          >
            {t('nav.newWebsite')}
          </button>
        ) : (
          <Link
            href={`/creator/${creatorId}/purchases`}
            className="magic-btn-primary px-2 h-7 inline-flex items-center text-xs"
          >
            {t('nav.selectPlan')}
          </Link>
        )}

        {primaryWebsite && (
          <a
            href={`/${primaryWebsite.subdomain}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden lg:inline-flex items-center magic-btn-secondary px-2 h-7 text-xs"
          >
            {t('nav.liveSite')}
          </a>
        )}

        <Link
          href={`/creator/${creatorId}/updates`}
          className="inline-flex items-center gap-1 h-7 px-2 border border-border bg-surface text-fg hover:bg-surface-hover text-xs font-medium"
          title="Product Updates"
        >
          <span>{t('nav.updates')}</span>
          {unreadUpdatesCount > 0 && (
            <span className="magic-pill-primary text-[10px] tabular-nums">
              {unreadUpdatesCount}
            </span>
          )}
        </Link>

        <NotificationBellControl
          apiUrl={creatorId ? creatorEndpoint('notifications') : null}
          room={creatorId ? `creator:${creatorId}` : null}
          socketEvent="creator:notification"
          storageKey={`creator_${creatorId || 'guest'}`}
          pageHref={`/creator/${creatorId}/notifications`}
          resolveLink={(raw) =>
            raw && creatorId ? raw.replace(/\{creatorId\}/g, String(creatorId)) : raw || null
          }
          buttonClassName="relative inline-flex items-center h-7 px-2 border border-border bg-surface text-fg hover:bg-surface-hover text-xs cursor-pointer"
        />

        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileDropdownOpen((p: any) => !p)}
            className="flex items-center gap-1.5 bg-surface-muted hover:bg-surface-hover border border-border px-2 h-7 text-xs text-fg font-medium cursor-pointer"
          >
            <span className="font-medium text-fg max-w-[100px] truncate">
              {creator?.name || 'Account'}
            </span>
            <span className="text-fg-subtle text-[10px]">▼</span>
          </button>

          {profileDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setProfileDropdownOpen(false)}
              />
              <div className="absolute right-0 mt-1 w-56 bg-surface border border-border p-2 z-50">
                <div className="px-2 py-1.5 border-b border-border space-y-1">
                  <p className="text-xs font-bold text-fg truncate">{creator?.name}</p>
                  <p className="text-[10px] text-fg-muted font-mono truncate">{creator?.email}</p>
                  <span className="magic-pill text-[10px] inline-block">
                    {activeSubscription?.package_name || 'Creator Tier'}
                  </span>
                </div>

                <div className="py-1 text-xs space-y-0.5">
                  <Link
                    href={`/creator/${creatorId}/profile`}
                    onClick={() => setProfileDropdownOpen(false)}
                    className="block px-2 py-1.5 text-fg-muted hover:text-fg hover:bg-surface-hover"
                  >
                    {t('Profile')}
                  </Link>
                  <Link
                    href={`/creator/${creatorId}/purchases`}
                    onClick={() => setProfileDropdownOpen(false)}
                    className="block px-2 py-1.5 text-fg-muted hover:text-fg hover:bg-surface-hover"
                  >
                    {t('Purchases & Plan')}
                  </Link>
                  <Link
                    href={`/creator/${creatorId}/settings`}
                    onClick={() => setProfileDropdownOpen(false)}
                    className="block px-2 py-1.5 text-fg-muted hover:text-fg hover:bg-surface-hover"
                  >
                    {t('Security & Sessions')}
                  </Link>
                </div>

                <div className="pt-1 border-t border-border">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-2 py-1.5 text-xs font-semibold text-primary hover:bg-primary-soft cursor-pointer"
                  >
                    {t('Sign Out')}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
