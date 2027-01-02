'use client';
import { useContext } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import useTranslation from 'next-translate/useTranslation';
import {
  FiBarChart2,
  FiGlobe,
  FiRepeat,
  FiPackage,
  FiCreditCard,
  FiLifeBuoy,
  FiStar,
  FiZap,
  FiUser,
  FiShield,
  FiBell,
  FiLayout,
  FiHome,
  FiLogOut,
  FiX,
} from 'react-icons/fi';
import { Context } from 'src/component/helper/Context';
import { creatorFetch } from 'src/app/(creator)/creator/api';

export const CREATOR_ICON_MAP: Record<string, any> = {
  'bar-chart': FiBarChart2,
  'globe': FiGlobe,
  'repeat': FiRepeat,
  'package': FiPackage,
  'credit-card': FiCreditCard,
  'life-buoy': FiLifeBuoy,
  'star': FiStar,
  'zap': FiZap,
  'bell': FiBell,
  'user': FiUser,
  'shield': FiShield,
  'layout': FiLayout,
};

export function getCreatorModuleIcon(iconKey?: string) {
  return (iconKey && CREATOR_ICON_MAP[iconKey]) || FiBarChart2;
}

export const CREATOR_NAV_SECTIONS = [
  {
    title: 'Workspace',
    links: [
      { href: '', label: 'Overview', exact: true, iconKey: 'bar-chart', icon: FiBarChart2 },
      { href: '/notifications', label: 'Notifications', iconKey: 'bell', icon: FiBell },
      { href: '/workspace', label: 'Websites', iconKey: 'globe', icon: FiGlobe },
      { href: '/themes', label: 'Themes', iconKey: 'layout', icon: FiLayout },
      { href: '/subscription', label: 'Subscription', iconKey: 'repeat', icon: FiRepeat },
      { href: '/purchases', label: 'Packages', iconKey: 'package', icon: FiPackage },
      { href: '/payments', label: 'Payments', iconKey: 'credit-card', icon: FiCreditCard },
    ],
  },
  {
    title: 'Support',
    links: [
      { href: '/tickets', label: 'Tickets', iconKey: 'life-buoy', icon: FiLifeBuoy },
      { href: '/reviews', label: 'Reviews', iconKey: 'star', icon: FiStar },
      { href: '/updates', label: 'Updates', iconKey: 'zap', icon: FiZap },
    ],
  },
  {
    title: 'Account',
    links: [
      { href: '/profile', label: 'Profile', iconKey: 'user', icon: FiUser },
      { href: '/settings', label: 'Security', iconKey: 'shield', icon: FiShield },
    ],
  },
];

export default function CreatorSidebar({
  isOpen,
  onClose,
  creator,
  activeSubscription,
  subscriptions = [],
  purchases = [],
  websites = [],
  stats = {},
  unreadUpdatesCount = 0,
}: any) {
  const { t } = useTranslation('common');
  const pathname = usePathname();
  const router = useRouter();
  const { setCreator, fetchCurrentUser } = useContext<any>(Context) || {};
  const creatorId = creator?.id;
  const basePath = creatorId ? `/creator/${creatorId}` : '/creator/login';
  const hasActivePlan = Boolean(stats?.hasActivePackage || activeSubscription?.is_active);
  const hasPurchaseHistory =
    (stats?.totalPurchases ?? purchases.length) > 0 ||
    (stats?.totalSubscriptions ?? subscriptions.length) > 0;
  const daysRemaining =
    stats?.daysRemaining ?? (activeSubscription?.current_period_end ? 30 : 0);
  const maxWebsites =
    stats?.maxWebsites ??
    (activeSubscription?.is_active
      ? activeSubscription?.websitesAllowed ?? activeSubscription?.max_websites ?? 1
      : 0);
  const websitesCount = websites.length;

  const isLinkActive = (link: any) => {
    const fullHref = `${basePath}${link.href}`;
    if (link.exact) {
      return pathname === fullHref || pathname === `${fullHref}/`;
    }
    return pathname.startsWith(fullHref);
  };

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

  const navContent = (
    <div className="flex flex-col h-full overflow-y-auto bg-surface text-fg text-xs">
      {onClose && (
        <div className="h-11 px-3 flex items-center justify-between border-b border-border bg-surface md:hidden sticky top-0 z-10">
          <span className="font-bold text-fg text-xs">{t('Creator')}</span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 border border-border bg-surface-muted px-2 py-0.5 text-xs cursor-pointer"
            aria-label={t('Close')}
          >
            <FiX className="w-3 h-3" />
            <span>{t('Close')}</span>
          </button>
        </div>
      )}

      <div className="p-2 space-y-2.5 flex-1">
        {CREATOR_NAV_SECTIONS.map((section: any) => (
          <div key={section.title} className="space-y-0.5">
            <div className="text-[10px] font-bold uppercase text-fg-subtle px-2 py-1 border-b border-border">
              {t(section.title)}
            </div>
            {section.links.map((link: any) => {
              const active = isLinkActive(link);
              const targetHref = `${basePath}${link.href}`;
              return (
                <Link
                  key={link.label}
                  href={targetHref}
                  onClick={onClose}
                  className={`flex items-center justify-between gap-1.5 px-2 py-1.5 text-xs ${
                    active
                      ? 'bg-primary text-light font-semibold'
                      : 'text-fg-muted hover:text-fg hover:bg-surface-hover font-medium'
                  }`}
                >
                  <span className="truncate">{t(link.label)}</span>

                  {link.href === '/workspace' && websitesCount > 0 && (
                    <span className={`text-[10px] font-mono tabular-nums px-1 border ${active ? 'border-light/40 text-light' : 'border-border bg-surface-muted text-fg-muted'}`}>
                      {websitesCount}
                    </span>
                  )}
                  {link.href === '/updates' && unreadUpdatesCount > 0 && (
                    <span className={`text-[10px] font-mono tabular-nums px-1 border ${active ? 'border-light/40 text-light' : 'border-primary-border bg-primary-soft text-primary'}`}>
                      {unreadUpdatesCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      <div className="p-2 m-2 border border-border bg-surface-muted space-y-1.5 text-xs">
        <div className="flex items-center justify-between text-[11px] font-semibold">
          <span className="text-fg-muted">{t('Websites')}</span>
          <span className="text-fg font-mono tabular-nums">
            {websitesCount} / {maxWebsites}
          </span>
        </div>
        <div className="w-full h-1.5 bg-bg border border-border overflow-hidden">
          <div
            className="h-full bg-primary"
            style={{
              width: `${
                maxWebsites > 0
                  ? Math.min(100, Math.round((websitesCount / maxWebsites) * 100))
                  : 0
              }%`,
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] pt-0.5 text-fg-muted">
          <span>
            {hasActivePlan
              ? daysRemaining > 0
                ? `${daysRemaining}d left`
                : 'Active'
              : hasPurchaseHistory
              ? 'Expired'
              : 'No plan'}
          </span>
          {hasActivePlan || hasPurchaseHistory ? (
            <Link
              href={`${basePath}/purchases`}
              className="text-primary font-semibold hover:underline"
            >
              {t('Renew')}
            </Link>
          ) : (
            <Link
              href="/packages"
              className="text-primary font-semibold hover:underline"
            >
              {t('Buy Plan')}
            </Link>
          )}
        </div>
      </div>

      <div className="p-2 border-t border-border bg-surface-muted space-y-1 sticky bottom-0">
        <Link
          href="/"
          onClick={onClose}
          className="w-full inline-flex items-center justify-center gap-1.5 border border-border bg-surface hover:bg-surface-hover py-1 px-2 text-xs font-medium text-fg"
        >
          <FiHome className="w-3 h-3 shrink-0" />
          <span>{t('Home')}</span>
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full inline-flex items-center justify-center gap-1.5 border border-secondary-border bg-secondary-soft text-secondary-dark dark:text-secondary-light hover:bg-secondary hover:text-light py-1 px-2 font-semibold text-xs cursor-pointer"
        >
          <FiLogOut className="w-3 h-3 shrink-0" />
          <span>{t('Logout')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div
        className={`fixed inset-0 top-11 bg-dark/50 z-40 md:hidden ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`fixed top-11 left-0 bottom-0 w-[200px] bg-surface z-50 md:hidden flex flex-col justify-between border-r border-border ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label={t('Creator Mobile Navigation')}
      >
        {navContent}
      </aside>

      <aside
        className="hidden md:flex md:w-[200px] md:flex-col md:shrink-0 bg-surface border-r border-border h-[calc(100vh-2.75rem)] sticky top-11 z-30"
        aria-label={t('Creator Desktop Navigation')}
      >
        {navContent}
      </aside>
    </>
  );
}
