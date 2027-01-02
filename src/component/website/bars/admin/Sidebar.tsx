'use client';
import React, { useContext, useState, useMemo, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import useTranslation from 'next-translate/useTranslation';
import {
    FiAward,
    FiBarChart2,
    FiBell,
    FiBook,
    FiBookOpen,
    FiBriefcase,
    FiCalendar,
    FiCheckCircle,
    FiCheckSquare,
    FiChevronRight,
    FiClipboard,
    FiClock,
    FiCreditCard,
    FiDollarSign,
    FiEdit3,
    FiExternalLink,
    FiFileText,
    FiFolder,
    FiGlobe,
    FiGrid,
    FiHome,
    FiImage,
    FiKey,
    FiLayers,
    FiList,
    FiMail,
    FiMessageSquare,
    FiPlusCircle,
    FiRss,
    FiSearch,
    FiSettings,
    FiShare2,
    FiShield,
    FiShoppingBag,
    FiSliders,
    FiStar,
    FiTag,
    FiTrash2,
    FiTrendingUp,
    FiUser,
    FiUserCheck,
    FiUserPlus,
    FiUsers,
    FiX,
} from 'react-icons/fi';
import { TenantWebsiteContext } from 'src/component/helper/WebsiteContext';
import adminNavDataDefault, { adminNavData as adminNavDataNamed } from './adminNavData';
import {
    extractSlugFromAdminPath,
    getAcademicDimensionLockInfo,
    getAdminModuleAccessLevel,
    hasSlugOrPathInWebsite,
    isAdminAuthorizedForNavItem,
    normalizeAdminPath,
    PATH_ALIAS_SLUGS,
} from 'src/lib/modules/moduleMappings';
const adminNavData = adminNavDataDefault || adminNavDataNamed || [];

const TOP_SECTION_ICONS: Record<string, any> = {
    Class: FiBookOpen,
    Students: FiUsers,
    Admissions: FiUserPlus,
    Attendance: FiCheckSquare,
    Teachers: FiUserCheck,
    Timesheet: FiClock,
    Exams: FiClipboard,
    Documents: FiFileText,
    Library: FiBook,
    Residence: FiHome,
    Notices: FiBell,
    Clubs: FiShare2,
    News: FiRss,
    Awards: FiAward,
    Events: FiCalendar,
    Alumni: FiStar,
    Institution: FiGlobe,
    Officers: FiBriefcase,
    Messages: FiMessageSquare,
    Finance: FiDollarSign,
    Salaries: FiCreditCard,
    Fees: FiDollarSign,
    Payments: FiCheckCircle,
    Purchase: FiShoppingBag,
    Config: FiSliders,
    Directory: FiGrid,
    Settings: FiSettings,
    Notifications: FiBell,
    Profile: FiUser,
    Preferences: FiKey,
};

function getSidebarItemIcon(item: any, FallbackIcon: any = FiFolder) {
    const title = String(item?.title || '');
    if (TOP_SECTION_ICONS[title]) {
        return TOP_SECTION_ICONS[title];
    }
    const p = String(item?.path || '').toLowerCase();
    if (!p) {
        if (/report/i.test(title)) return FiBarChart2;
        if (/idcard|card/i.test(title)) return FiCreditCard;
        if (/attend/i.test(title)) return FiCheckSquare;
        if (/migrat/i.test(title)) return FiTrendingUp;
        if (/search/i.test(title)) return FiSearch;
        if (/exit|delete|drop/i.test(title)) return FiTrash2;
        if (/edit|update/i.test(title)) return FiEdit3;
        if (/mark|result/i.test(title)) return FiAward;
        if (/issue|return/i.test(title)) return FiBook;
        if (/pay|fee|salary/i.test(title)) return FiDollarSign;
        if (/profile|basic|info/i.test(title)) return FiUser;
        return FallbackIcon;
    }
    if (p.includes('security')) return FiShield;
    if (p.includes('quota')) return FiBarChart2;
    if (p.includes('page-builder') || p.includes('poster')) return FiImage;
    if (p.includes('cbt') || p.includes('exam')) return FiClipboard;
    if (p.includes('lms') || p.includes('classroom')) return FiBookOpen;
    if (p.includes('progression') || p.includes('migration')) return FiTrendingUp;
    if (p.includes('mail')) return FiMail;
    if (p.includes('sms') || p.includes('message') || p.includes('contact')) return FiMessageSquare;
    if (p.includes('transaction') || p.includes('accounting') || p.includes('payment') || p.includes('fee')) return FiDollarSign;
    if (p.includes('salary') || p.includes('payroll')) return FiCreditCard;
    if (p.includes('create') || p.includes('registration') || p.includes('new') || p.includes('apply')) return FiPlusCircle;
    if (p.includes('delete') || p.includes('drop') || p.includes('exit') || p.includes('spam')) return FiTrash2;
    if (p.includes('search')) return FiSearch;
    if (p.includes('notice')) return FiBell;
    if (p.includes('event')) return FiCalendar;
    if (p.includes('award') || p.includes('merit')) return FiAward;
    if (p.includes('library') || p.includes('book')) return FiBook;
    if (p.includes('residence') || p.includes('hall')) return FiHome;
    if (p.includes('club')) return FiShare2;
    if (p.includes('template') || p.includes('tc') || p.includes('certificate') || p.includes('testimonial') || p.includes('receipt') || p.includes('admit')) return FiFileText;
    if (p.includes('attendance') || p.includes('verify')) return FiCheckSquare;
    if (p.includes('teacher') || p.includes('officer') || p.includes('board')) return FiUserCheck;
    if (p.includes('student') || p.includes('alumni') || p.includes('guardian')) return FiUsers;
    if (p.includes('subject')) return FiBookOpen;
    if (p.includes('department') || p.includes('class')) return FiLayers;
    if (p.includes('configure') || p.includes('setting')) return FiSettings;
    if (p.includes('system')) return FiSliders;
    if (p.includes('module')) return FiGrid;
    if (p.includes('profile')) return FiUser;
    if (p.includes('list')) return FiList;
    if (p.includes('category') || p.includes('grade') || p.includes('designation')) return FiTag;
    return FallbackIcon;
}
const normalizePath = (p: any) => {
    if (!p)
        return '';
    const clean = p.split('?')[0].split('#')[0].replace(/\/+$/, '');
    return clean || '/';
};
const getAdminUrl = (rawPath: any) => {
    if (!rawPath)
        return '#';
    const clean = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    if (clean === '/' || clean === '/admin-panel')
        return '/admin-panel';
    return clean.startsWith('/admin-panel') ? clean : `/admin-panel${clean}`;
};
const checkIsActive = (itemPath: any, currentPathname: any) => {
    if (!itemPath)
        return false;
    const target = normalizePath(getAdminUrl(itemPath));
    const current = normalizePath(currentPathname);
    if (current === target)
        return true;
    return false;
};
const hasActiveChild = (item: any, pathname: any) => {
    if (item.path && checkIsActive(item.path, pathname)) {
        return true;
    }
    if (item.children && Array.isArray(item.children)) {
        return item.children.some((child: any) => hasActiveChild(child, pathname));
    }
    return false;
};
function AccessBadge({ accessLevel }: { accessLevel: string }) {
    const styles: Record<string, string> = {
        Owner: 'bg-surface-muted bg-surface-hover text-fg-muted border-border',
        Edit: 'bg-primary/10 text-primary dark:text-primary-light border-primary/20',
        View: 'bg-bg-subtle bg-surface-hover text-fg-subtle border-border',
    };
    const cls = styles[accessLevel];
    if (!cls)
        return null;
    return (<span className={`inline-flex items-center px-1 py-0 text-[9px] font-semibold border shrink-0 ${cls}`}>
      {accessLevel}
    </span>);
}
const SubCollapsibleGroup = ({ group, pathname, onCloseMobile, forceOpenState = null, parentIcon }: any) => {
    const { t } = useTranslation('common');
    const isInitiallyActive = useMemo(() => hasActiveChild(group, pathname), [group, pathname]);
    const [userToggled, setUserToggled] = useState<any>(null);
    const [prevSync, setPrevSync] = useState<any>({ isInitiallyActive, forceOpenState });
    if (prevSync.isInitiallyActive !== isInitiallyActive || prevSync.forceOpenState !== forceOpenState) {
        setPrevSync({ isInitiallyActive, forceOpenState });
        setUserToggled(null);
    }
    const isOpen = userToggled !== null ? userToggled : (forceOpenState !== null ? forceOpenState : isInitiallyActive);
    const GroupIcon = getSidebarItemIcon(group, parentIcon || FiFolder);
    return (<div className="flex flex-col my-0.5">
      <button type="button" onClick={() => setUserToggled(!isOpen)} className={`flex items-center justify-between w-full px-2 py-1 text-[11px] font-semibold cursor-pointer ${isInitiallyActive
            ? 'text-primary dark:text-primary-light bg-primary-soft'
            : 'text-fg-muted hover:text-fg hover:bg-surface-hover'}`}>
        <span className="flex items-center gap-1 truncate pr-1">
          <span className="truncate">{t(group.title)}</span>
        </span>
        <FiChevronRight className={`w-3 h-3 shrink-0 ${isOpen ? 'rotate-90 text-primary' : 'text-fg-subtle'}`}/>
      </button>

      {isOpen && (<div className="flex flex-col pl-2 border-l border-border ml-1.5 py-0.5">
          {group.children?.map((child: any, idx: any) => {
                if (child.children && Array.isArray(child.children)) {
                    return (<SubCollapsibleGroup key={child.title || idx} group={child} pathname={pathname} onCloseMobile={onCloseMobile} forceOpenState={forceOpenState} parentIcon={GroupIcon}/>);
                }
                const target = getAdminUrl(child.path);
                const isActive = checkIsActive(child.path, pathname);
                const label = t(child.displayTitle || child.title);
                return (<Link key={child.path || idx} href={target} onClick={onCloseMobile} className={`flex items-center justify-between gap-1 px-2 py-1 text-[11px] ${isActive
                        ? 'bg-primary text-light font-semibold'
                        : 'text-fg-muted hover:text-fg hover:bg-surface-hover font-normal'}`} title={label}>
                <span className="truncate">{label}</span>
              </Link>);
            })}
        </div>)}
    </div>);
};
const NavModuleAccordion = ({ module, pathname, onCloseMobile, forceOpenState = null }: any) => {
    const { t } = useTranslation('common');
    const isInitiallyActive = useMemo(() => hasActiveChild(module, pathname), [module, pathname]);
    const [userToggled, setUserToggled] = useState<any>(null);
    const [prevSync, setPrevSync] = useState<any>({ isInitiallyActive, forceOpenState });
    if (prevSync.isInitiallyActive !== isInitiallyActive || prevSync.forceOpenState !== forceOpenState) {
        setPrevSync({ isInitiallyActive, forceOpenState });
        setUserToggled(null);
    }
    const isOpen = userToggled !== null ? userToggled : (forceOpenState !== null ? forceOpenState : isInitiallyActive);
    const ModuleIcon = getSidebarItemIcon(module, FiFolder);
    if (module.path && (!module.children || module.children.length === 0)) {
        const target = getAdminUrl(module.path);
        const isActive = checkIsActive(module.path, pathname);
        const label = t(module.displayTitle || module.title);
        return (<Link href={target} onClick={onCloseMobile} className={`flex items-center justify-between gap-1.5 w-full px-2 py-1.5 text-xs cursor-pointer ${isActive
                ? 'bg-primary text-light font-semibold'
                : 'text-fg-muted hover:bg-surface-hover hover:text-fg font-medium'}`} title={label}>
        <span className="truncate">{label}</span>
      </Link>);
    }
    return (<div className="flex flex-col">
      <button type="button" onClick={() => setUserToggled(!isOpen)} className={`flex items-center justify-between w-full px-2 py-1.5 text-xs cursor-pointer ${isInitiallyActive
            ? 'bg-surface-muted text-fg font-bold border-b border-border'
            : 'text-fg hover:bg-surface-hover font-semibold'}`}>
        <span className="truncate pr-1">{t(module.title)}</span>
        <FiChevronRight className={`w-3 h-3 shrink-0 ${isOpen ? 'rotate-90 text-primary' : 'text-fg-subtle'}`}/>
      </button>

      {isOpen && (<div className="flex flex-col pl-2 border-l border-border ml-1.5 py-0.5">
          {module.children?.map((item: any, idx: any) => {
                if (item.children && Array.isArray(item.children)) {
                    return (<SubCollapsibleGroup key={item.title || idx} group={item} pathname={pathname} onCloseMobile={onCloseMobile} forceOpenState={forceOpenState} parentIcon={ModuleIcon}/>);
                }
                const target = getAdminUrl(item.path);
                const isActive = checkIsActive(item.path, pathname);
                const label = t(item.displayTitle || item.title);
                return (<Link key={item.path || idx} href={target} onClick={onCloseMobile} className={`flex items-center justify-between gap-1 px-2 py-1 text-[11.5px] ${isActive
                        ? 'bg-primary text-light font-semibold'
                        : 'text-fg-muted hover:text-fg hover:bg-surface-hover font-normal'}`} title={label}>
                <span className="truncate">{label}</span>
              </Link>);
            })}
        </div>)}
    </div>);
};
const Sidebar = ({ allowedModules = null, allowedPaths = null, isDevAdmin = false, adminPermissions = null }: any) => {
    const { t } = useTranslation('common');
    const pathname = usePathname();
    const router = useRouter();
    const context = useContext<any>(TenantWebsiteContext) || {};
    const { adminSidebar, setAdminSidebar, tenantUrl, website } = context;
    const [filterQuery, setFilterQuery] = useState<any>('');
    const [globalExpandState, setGlobalExpandState] = useState<any>(null);
    const [activeSearchIdx, setActiveSearchIdx] = useState<number>(0);
    const scrollContainerRef = useRef<any>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const closeMobile = useCallback(() => {
        if (typeof setAdminSidebar === 'function')
            setAdminSidebar(false);
    }, [setAdminSidebar]);
    const focusSearchInput = useCallback(() => {
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
            if (typeof setAdminSidebar === 'function')
                setAdminSidebar(true);
            if (typeof setAdminSidebar === 'function')
                setAdminSidebar(true);
        }
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
        }
        requestAnimationFrame(() => {
            searchInputRef.current?.focus();
            searchInputRef.current?.select();
        });
    }, [setAdminSidebar, setAdminSidebar]);
    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                focusSearchInput();
            }
        };
        const handleCustomFocus = () => {
            focusSearchInput();
        };
        window.addEventListener('keydown', handleGlobalKeyDown);
        window.addEventListener('focus-admin-sidebar-search', handleCustomFocus);
        return () => {
            window.removeEventListener('keydown', handleGlobalKeyDown);
            window.removeEventListener('focus-admin-sidebar-search', handleCustomFocus);
        };
    }, [focusSearchInput]);
    const isMobileOpen = Boolean(adminSidebar || adminSidebar);
    const websiteAllowedSlugs = useMemo(() => {
        if (Array.isArray(website?.allowed_control_module_slugs) && website.allowed_control_module_slugs.length > 0) {
            return website.allowed_control_module_slugs;
        }
        if (Array.isArray(website?.allowed_control_modules)) {
            return website.allowed_control_modules.map((m: any) => m?.slug).filter(Boolean);
        }
        return [];
    }, [website?.allowed_control_module_slugs, website?.allowed_control_modules]);
    const websiteAllowedPaths = useMemo(() => {
        if (Array.isArray(website?.allowed_control_module_paths) && website.allowed_control_module_paths.length > 0) {
            return website.allowed_control_module_paths;
        }
        if (Array.isArray(website?.allowed_control_modules)) {
            return website.allowed_control_modules.map((m: any) => m?.path).filter(Boolean);
        }
        return [];
    }, [website?.allowed_control_module_paths, website?.allowed_control_modules]);
    const moduleMetadataMap = useMemo(() => {
        const byPath = new Map<string, any>();
        const bySlug = new Map<string, any>();
        const list = Array.isArray(website?.allowed_control_modules) ? website.allowed_control_modules : [];
        for (const m of list) {
            if (!m)
                continue;
            const normP = normalizeAdminPath(m.path);
            if (normP)
                byPath.set(normP, m);
            if (m.slug)
                bySlug.set(String(m.slug).trim().toLowerCase(), m);
        }
        return { byPath, bySlug };
    }, [website?.allowed_control_modules]);
    const academicConfig = website?.academic_config || website?.academicConfig || null;
    const filteredNavData = useMemo(() => {
        const hasWebsiteModuleFilter = websiteAllowedSlugs.length > 0 || websiteAllowedPaths.length > 0;
        const adminAllowedSlugs = Array.isArray(allowedModules) ? allowedModules : [];
        const adminAllowedPaths = Array.isArray(allowedPaths) ? allowedPaths : [];
        const hasAllBypass = isDevAdmin || adminAllowedSlugs.some((m: any) => String(m).toLowerCase().trim() === 'all');

        const resolveModuleMeta = (item: any) => {
            const normP = normalizeAdminPath(item.path);
            if (normP && moduleMetadataMap.byPath.has(normP)) {
                return moduleMetadataMap.byPath.get(normP);
            }
            const slug = extractSlugFromAdminPath(normP);
            if (slug && moduleMetadataMap.bySlug.has(slug)) {
                return moduleMetadataMap.bySlug.get(slug);
            }
            const aliases = PATH_ALIAS_SLUGS[normP];
            if (aliases) {
                for (const a of aliases) {
                    if (moduleMetadataMap.bySlug.has(a))
                        return moduleMetadataMap.bySlug.get(a);
                }
            }
            return null;
        };

        const decorateLeaf = (item: any) => {
            if (!item?.path)
                return null;
            if (hasWebsiteModuleFilter && !hasSlugOrPathInWebsite(item.path, websiteAllowedSlugs, websiteAllowedPaths, item.module)) {
                return null;
            }
            if (!hasAllBypass && !isAdminAuthorizedForNavItem(item.path, adminAllowedSlugs, adminAllowedPaths, item.module)) {
                return null;
            }
            const meta = resolveModuleMeta(item);
            const lockInfo = getAcademicDimensionLockInfo(item.path, academicConfig);
            if (lockInfo.locked) {
                return null;
            }
            const accessLevel = getAdminModuleAccessLevel(item.path, adminPermissions, hasAllBypass, item.module);
            return {
                ...item,
                displayTitle: item.title || meta?.name,
                accessLevel,
            };
        };

        const filterItem = (item: any): any => {
            if (item.children && Array.isArray(item.children)) {
                const allowedChildren = item.children.map(filterItem).filter(Boolean);
                if (allowedChildren.length > 0) {
                    return {
                        ...item,
                        children: allowedChildren,
                    };
                }
                if (item.path) {
                    const decorated = decorateLeaf(item);
                    return decorated ? { ...decorated, children: [] } : null;
                }
                return null;
            }
            return decorateLeaf(item);
        };
        return adminNavData.map(filterItem).filter(Boolean);
    }, [allowedModules, allowedPaths, isDevAdmin, adminPermissions, websiteAllowedSlugs, websiteAllowedPaths, moduleMetadataMap, academicConfig]);
    const flatSearchList = useMemo(() => {
        if (!filterQuery.trim())
            return [];
        const q = filterQuery.toLowerCase().trim();
        const results: any[] = [];
        const recurse = (items: any, parent: any = '') => {
            for (const item of items) {
                const label = item.displayTitle || item.title;
                const fullTitle = parent ? `${parent} > ${label}` : label;
                if (item.path &&
                    (label.toLowerCase().includes(q) ||
                        item.title.toLowerCase().includes(q) ||
                        fullTitle.toLowerCase().includes(q) ||
                        item.path.toLowerCase().includes(q))) {
                    results.push({
                        title: label,
                        fullTitle,
                        path: item.path,
                        accessLevel: item.accessLevel,
                        icon: getSidebarItemIcon(item, FiFolder),
                    });
                }
                if (item.children) {
                    recurse(item.children, fullTitle);
                }
            }
        };
        recurse(filteredNavData);
        return results.slice(0, 20);
    }, [filterQuery, filteredNavData]);
    const isDashboardActive = pathname === '/admin-panel' ||
        pathname === '/admin-panel/' ||
        normalizePath(pathname).endsWith('/admin-panel');
    const safeSearchIdx = flatSearchList.length > 0 ? Math.min(activeSearchIdx, flatSearchList.length - 1) : 0;
    const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            setFilterQuery('');
            searchInputRef.current?.blur();
            return;
        }
        if (flatSearchList.length === 0)
            return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveSearchIdx((prev) => (prev + 1) % flatSearchList.length);
        }
        else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveSearchIdx((prev) => (prev - 1 + flatSearchList.length) % flatSearchList.length);
        }
        else if (e.key === 'Enter') {
            const chosen = flatSearchList[safeSearchIdx];
            if (chosen?.path) {
                e.preventDefault();
                closeMobile();
                setFilterQuery('');
                router.push(getAdminUrl(chosen.path));
            }
        }
    };
    const toggleAllAccordions = () => {
        setGlobalExpandState((prev: any) => (prev === true ? false : true));
    };
    return (<>
      {isMobileOpen && (<div className="fixed inset-0 top-11 bg-dark/50 z-30 md:hidden" onClick={closeMobile}/>)}

      <aside className={`fixed md:sticky top-11 left-0 z-30 h-[calc(100dvh-2.75rem)] max-h-[calc(100dvh-2.75rem)] w-[200px] shrink-0 bg-surface border-r border-border flex flex-col justify-between overflow-hidden md:translate-x-0 ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div ref={scrollContainerRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 space-y-1 scrollbar-thin">
          <div className="pb-2 border-b border-border">
            <div className="relative flex items-center">
              <FiSearch className="w-3 h-3 text-fg-subtle absolute left-2 pointer-events-none"/>
              <input ref={searchInputRef} type="text" aria-label={t("Search sidebar modules")} placeholder={t("Filter...")} value={filterQuery} onChange={(e: any) => {
            setFilterQuery(e.target.value);
            setActiveSearchIdx(0);
        }} onKeyDown={handleSearchKeyDown} className="w-full text-xs pl-7 pr-6 py-1 border border-border bg-bg text-fg focus:outline-hidden focus:border-primary"/>
              {filterQuery && (<button type="button" onClick={() => setFilterQuery('')} aria-label={t("Clear sidebar search")} className="absolute right-1.5 text-fg-subtle hover:text-fg cursor-pointer">
                  <FiX className="w-3 h-3"/>
                </button>)}
            </div>
          </div>

          {filterQuery.trim() ? (<div className="space-y-0.5 pt-1">
              <div className="flex items-center justify-between px-1 pb-1 border-b border-border">
                <p className="text-[10px] font-bold text-fg-subtle uppercase">
                  Found ({flatSearchList.length})
                </p>
                <button type="button" onClick={() => setFilterQuery('')} className="text-[10px] text-primary hover:underline cursor-pointer">
                  {t("Clear")}</button>
              </div>
              {flatSearchList.length === 0 ? (<p className="text-xs text-fg-subtle py-3 text-center">{t("No matching modules found")}</p>) : (flatSearchList.map((res: any, idx: number) => {
                const target = getAdminUrl(res.path);
                const isActive = checkIsActive(res.path, pathname);
                const isHighlighted = idx === safeSearchIdx;
                return (<Link key={`${res.path}-${res.fullTitle}`} href={target} onClick={() => {
                        closeMobile();
                        setFilterQuery('');
                    }} className={`block px-2 py-1 text-xs truncate ${isActive
                        ? 'bg-primary text-light font-semibold'
                        : isHighlighted
                            ? 'bg-surface-hover text-fg font-medium'
                            : 'text-fg-muted hover:bg-surface-hover hover:text-fg'}`} title={res.fullTitle}>
                      {res.title}
                    </Link>);
            }))}
            </div>) : (<>
              <div className="pt-0.5">
                <Link href={getAdminUrl('/admin-panel')} onClick={closeMobile} className={`block w-full px-2 py-1.5 text-xs cursor-pointer ${isDashboardActive
                ? 'bg-primary text-light font-semibold'
                : 'text-fg hover:bg-surface-hover font-semibold'}`}>
                  {t('Overview')}
                </Link>
              </div>

              <div className="pt-1.5 border-t border-border space-y-0.5">
                <div className="flex items-center justify-between px-2 pb-1">
                  <p className="text-[10px] font-bold text-fg-subtle uppercase">
                    {t('Modules')} ({filteredNavData.length})
                  </p>
                  <button type="button" onClick={toggleAllAccordions} className="text-[10px] text-primary hover:underline cursor-pointer">
                    {globalExpandState === true ? 'Collapse' : 'Expand'}
                  </button>
                </div>

                {filteredNavData.map((module: any, idx: any) => (<NavModuleAccordion key={`${module.title}-${idx}`} module={module} pathname={pathname} onCloseMobile={closeMobile} forceOpenState={globalExpandState}/>))}
              </div>
            </>)}
        </div>

        <div className="p-2 border-t border-border bg-surface-muted shrink-0">
          <Link href={typeof tenantUrl === 'function' ? tenantUrl('/') : '/'} className="w-full inline-flex items-center justify-center gap-1.5 px-2 py-1 border border-border bg-surface text-xs font-medium text-fg hover:bg-surface-hover">
            <FiExternalLink className="w-3 h-3 text-fg-subtle"/>
            <span>{t('Portal')}</span>
          </Link>
        </div>
      </aside>
    </>);
};
export default Sidebar;
