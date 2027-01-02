'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import useTranslation from 'next-translate/useTranslation';
import {
    FiTerminal,
    FiBarChart2,
    FiCheckSquare,
    FiBell,
    FiClipboard,
    FiMessageSquare,
    FiGlobe,
    FiUsers,
    FiUserPlus,
    FiMail,
    FiPackage,
    FiTag,
    FiLayers,
    FiRepeat,
    FiShoppingBag,
    FiCreditCard,
    FiAward,
    FiShield,
    FiFileText,
    FiStar,
    FiEdit3,
    FiBookOpen,
    FiZap,
    FiPlayCircle,
    FiHelpCircle,
    FiLifeBuoy,
    FiMessageCircle,
    FiInbox,
    FiFlag,
    FiShare2,
    FiInstagram,
    FiPhoneCall,
    FiCode,
    FiKey,
    FiDollarSign,
    FiUserCheck,
    FiCheckCircle,
    FiDatabase,
    FiAlertOctagon,
    FiSettings,
    FiUser,
    FiLayout,
    FiHome,
    FiLogOut,
    FiX,
} from 'react-icons/fi';
import {
    DEVELOPER_NAV_SECTIONS_DATA,
    isDeveloperLinkAllowed,
    getAllowedDeveloperLinks,
} from 'src/lib/developer/navModules';

export const DEVELOPER_ICON_MAP: Record<string, any> = {
    'terminal': FiTerminal,
    'bar-chart': FiBarChart2,
    'check-square': FiCheckSquare,
    'bell': FiBell,
    'clipboard': FiClipboard,
    'message-square': FiMessageSquare,
    'globe': FiGlobe,
    'users': FiUsers,
    'user-plus': FiUserPlus,
    'mail': FiMail,
    'package': FiPackage,
    'tag': FiTag,
    'layers': FiLayers,
    'repeat': FiRepeat,
    'shopping-bag': FiShoppingBag,
    'credit-card': FiCreditCard,
    'user-check': FiUserCheck,
    'award': FiAward,
    'shield': FiShield,
    'file-text': FiFileText,
    'star': FiStar,
    'edit': FiEdit3,
    'book-open': FiBookOpen,
    'zap': FiZap,
    'play-circle': FiPlayCircle,
    'help-circle': FiHelpCircle,
    'life-buoy': FiLifeBuoy,
    'message-circle': FiMessageCircle,
    'inbox': FiInbox,
    'flag': FiFlag,
    'share': FiShare2,
    'instagram': FiInstagram,
    'phone-call': FiPhoneCall,
    'code': FiCode,
    'key': FiKey,
    'dollar-sign': FiDollarSign,
    'check-circle': FiCheckCircle,
    'database': FiDatabase,
    'alert-octagon': FiAlertOctagon,
    'settings': FiSettings,
    'user': FiUser,
    'palette': FiLayout,
};

export function getDeveloperModuleIcon(iconKey?: string) {
    return (iconKey && DEVELOPER_ICON_MAP[iconKey]) || FiTerminal;
}

export const ADMIN_NAV_SECTIONS = DEVELOPER_NAV_SECTIONS_DATA.map((section) => ({
    ...section,
    links: section.links.map((link) => ({
        ...link,
        icon: getDeveloperModuleIcon(link.iconKey),
    })),
}));
export const DEVELOPER_NAV_SECTIONS = ADMIN_NAV_SECTIONS;

export { isDeveloperLinkAllowed, getAllowedDeveloperLinks };

export default function DeveloperSidebar({ isOpen, onClose, currentUser = null }: any) {
    const { t } = useTranslation('common');
    const pathname = usePathname();
    const router = useRouter();
    const isLinkAllowed = (link: any) => isDeveloperLinkAllowed(link, currentUser);
    const handleLogout = async () => {
        try {
            await fetch('/api/developer/me/logout', {
                method: 'POST',
            });
            router.push('/developer-auth/login');
            router.refresh();
        }
        catch (e: any) {
            router.push('/developer-auth/login');
        }
    };
    const isLinkActive = (link: any) => {
        const linkBase = link.href.split('?')[0];
        if (link.exact) {
            return (pathname === linkBase &&
                (!link.href.includes('?') ||
                    (typeof window !== 'undefined' && window.location.search === link.href.slice(link.href.indexOf('?')))));
        }
        return pathname === linkBase || pathname.startsWith(`${linkBase}/`);
    };
    const navContent = (<div className="flex flex-col h-full overflow-y-auto bg-surface text-fg">
      {onClose && (<div className="h-11 px-3 flex items-center justify-between border-b border-border bg-surface md:hidden sticky top-0 z-10">
          <span className="text-xs font-bold text-fg">{t('Navigation')}</span>
          <button type="button" onClick={onClose} className="inline-flex items-center gap-1 border border-border bg-surface-muted px-2 py-0.5 text-xs cursor-pointer" aria-label={t('Close')}>
            <FiX className="w-3 h-3"/>
            <span>{t('Close')}</span>
          </button>
        </div>)}

      <div className="p-2 space-y-2.5 flex-1">
        {DEVELOPER_NAV_SECTIONS.map((section: any) => {
            const visibleLinks = section.links.filter(isLinkAllowed);
            if (visibleLinks.length === 0)
                return null;
            return (<div key={section.title} className="space-y-0.5">
              <div className="text-[10px] font-bold uppercase text-fg-subtle px-2 py-1 border-b border-border">
                {t(section.title)}
              </div>
              {visibleLinks.map((link: any) => {
                    const active = isLinkActive(link);
                    return (<Link key={link.href} href={link.href} onClick={onClose} className={`block px-2 py-1 text-xs truncate ${active
                            ? 'bg-primary text-light font-semibold'
                            : 'text-fg-muted hover:text-fg hover:bg-surface-hover font-medium'}`}>
                    {t(link.label)}
                  </Link>);
                })}
            </div>);
        })}
      </div>

      <div className="p-2 border-t border-border bg-surface-muted space-y-1 sticky bottom-0">
        <Link href="/" onClick={onClose} className="w-full inline-flex items-center justify-center gap-1.5 border border-border bg-surface hover:bg-surface-hover py-1 px-2 text-xs font-medium text-fg">
          <FiHome className="w-3 h-3 shrink-0"/>
          <span>{t('Home')}</span>
        </Link>
        <button type="button" onClick={handleLogout} className="w-full inline-flex items-center justify-center gap-1.5 border border-secondary-border bg-secondary-soft text-secondary-dark dark:text-secondary-light hover:bg-secondary hover:text-light py-1 px-2 text-xs font-semibold cursor-pointer">
          <FiLogOut className="w-3 h-3 shrink-0"/>
          <span>{t('Logout')}</span>
        </button>
      </div>
    </div>);
    return (<>
      <div className={`fixed inset-0 top-11 bg-dark/50 z-40 md:hidden ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`} onClick={onClose} aria-hidden="true"/>

      <aside className={`fixed top-11 left-0 bottom-0 w-[200px] bg-surface border-r border-border z-50 md:hidden flex flex-col justify-between ${isOpen ? 'translate-x-0' : '-translate-x-full'}`} aria-label={t("Developer Mobile Navigation")}>
        {navContent}
      </aside>

      <aside className="hidden md:flex md:w-[200px] md:flex-col md:shrink-0 bg-surface border-r border-border h-[calc(100vh-2.75rem)] sticky top-11 z-30" aria-label={t("Developer Desktop Navigation")}>
        {navContent}
      </aside>
    </>);
}
