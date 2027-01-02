'use client';
import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { SITE_NAME } from 'src/lib/constants/site';
import { useRouter } from 'next/navigation';
import { Context } from 'src/component/helper/Context';
import LanguageSwitcher from 'src/component/common/LanguageSwitcher';
import NotificationBellControl from 'src/component/common/NotificationBellControl';
import { getAllowedDeveloperLinks, getDeveloperModuleIcon } from 'src/component/marketing/developer/Sidebar';
import { filterDeveloperModules } from 'src/lib/developer/navModules';
import {
    FiBox,
    FiLogOut,
    FiMenu,
    FiMoon,
    FiSearch,
    FiSettings,
    FiSun,
    FiTerminal,
    FiUser,
    FiX,
} from 'react-icons/fi';
import useTranslation from 'next-translate/useTranslation';

export default function AdminNavbar({ onToggleSidebar, currentUser = null }: any) {
  const { t } = useTranslation('common');
    const router = useRouter();
    const { theme = 'light', toggleTheme } = useContext<any>(Context) || {};
    const isDark = theme === 'dark';

    const [searchQuery, setSearchQuery] = useState('');
    const [searchOpen, setSearchOpen] = useState(false);
    const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const [remoteResultState, setRemoteResultState] = useState<{ query: string; modules: any[] } | null>(null);
    const [isSearching, setIsSearching] = useState(false);

    const searchContainerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const mobileSearchInputRef = useRef<HTMLInputElement>(null);

    const allowedModules = useMemo(() => getAllowedDeveloperLinks(currentUser), [currentUser]);
    const localFilteredModules = useMemo(
        () => filterDeveloperModules(allowedModules, searchQuery),
        [allowedModules, searchQuery]
    );
    const filteredModules =
        searchOpen && remoteResultState && remoteResultState.query === searchQuery
            ? remoteResultState.modules
            : localFilteredModules;

    useEffect(() => {
        if (!searchOpen) {
            return;
        }

        const controller = new AbortController();
        const currentQuery = searchQuery;
        const timer = setTimeout(async () => {
            setIsSearching(true);
            try {
                const res = await fetch(
                    `/api/developer/module-search?q=${encodeURIComponent(currentQuery)}`,
                    { signal: controller.signal }
                );
                if (res.ok) {
                    const data = await res.json();
                    if (data?.success && Array.isArray(data.modules)) {
                        setRemoteResultState({ query: currentQuery, modules: data.modules });
                    }
                }
            }
            catch (err: any) {
                if (err?.name !== 'AbortError') {
                    setRemoteResultState(null);
                }
            }
            finally {
                setIsSearching(false);
            }
        }, currentQuery.trim() ? 100 : 0);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [searchOpen, searchQuery]);

    const safeActiveIndex = filteredModules.length > 0 ? Math.min(activeIndex, filteredModules.length - 1) : 0;

    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
                if (isMobile) {
                    setMobileSearchOpen(true);
                    setSearchOpen(true);
                    setTimeout(() => {
                        mobileSearchInputRef.current?.focus();
                        mobileSearchInputRef.current?.select();
                    }, 0);
                }
                else {
                    setSearchOpen(true);
                    searchInputRef.current?.focus();
                    searchInputRef.current?.select();
                }
            }
        };
        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, []);

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
                setSearchOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const closeSearch = () => {
        setSearchOpen(false);
        setMobileSearchOpen(false);
        setSearchQuery('');
        setActiveIndex(0);
    };

    const handleSelectModule = (href: string) => {
        closeSearch();
        searchInputRef.current?.blur();
        mobileSearchInputRef.current?.blur();
        router.push(href);
    };

    const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            setSearchOpen(false);
            setMobileSearchOpen(false);
            e.currentTarget.blur();
            return;
        }
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!searchOpen) {
                setSearchOpen(true);
            }
            if (filteredModules.length > 0) {
                setActiveIndex((prev) => (prev + 1) % filteredModules.length);
            }
            return;
        }
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (filteredModules.length > 0) {
                setActiveIndex((prev) => (prev - 1 + filteredModules.length) % filteredModules.length);
            }
            return;
        }
        if (e.key === 'Enter' && filteredModules.length > 0) {
            e.preventDefault();
            const target = filteredModules[safeActiveIndex];
            if (target?.href) {
                handleSelectModule(target.href);
            }
        }
    };

    const handleLogout = async () => {
        try {
            await fetch('/api/developer/me/logout', {
                method: 'POST',
            });
        }
        catch (_: any) { }
        router.push('/developer-auth/login');
        router.refresh();
    };

    const renderResultsDropdown = () => {
        if (!searchOpen) {
            return null;
        }
        return (<div role="listbox" aria-label={t("Allowed developer modules")} className="absolute left-0 right-0 top-full mt-1 border border-border bg-surface overflow-hidden z-50">
            <div className="px-2.5 py-1 border-b border-border bg-surface-muted flex items-center justify-between text-[10px] font-bold uppercase text-fg-subtle tabular-nums">
                <span>Allowed Modules ({filteredModules.length}){isSearching ? ' · Searching...' : ''}</span>
                <span className="hidden sm:inline font-normal normal-case">{t("↑↓ navigate · ↵ open · Esc close")}</span>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-border">
                {filteredModules.length === 0 ? (<div className="px-3 py-4 text-center text-xs text-fg-muted">
                    No allowed modules match &ldquo;{searchQuery}&rdquo;.</div>) : (filteredModules.map((item: any, idx: number) => {
                    const isSelected = idx === safeActiveIndex;
                    return (<button key={item.href} type="button" role="option" aria-selected={isSelected} onMouseEnter={() => setActiveIndex(idx)} onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectModule(item.href);
                    }} className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left cursor-pointer text-xs ${isSelected
                        ? 'bg-primary text-light font-semibold'
                        : 'text-fg-muted hover:bg-surface-hover hover:text-fg'}`}>
                        <span className="truncate">{item.label}</span>
                    </button>);
                }))}
            </div>
        </div>);
    };

    return (<header ref={searchContainerRef} className="fixed top-0 left-0 right-0 w-full bg-surface z-40 border-b border-border">
        <nav className="w-full flex flex-row items-center justify-between gap-2 px-3 h-11">
            <div className="flex items-center gap-2 shrink-0">
                <button type="button" onClick={onToggleSidebar} className="md:hidden inline-flex items-center justify-center h-7 px-2 border border-border bg-surface text-fg text-xs font-medium cursor-pointer" aria-label={t("Toggle navigation")}>
                    <FiMenu className="w-3.5 h-3.5" />
                </button>
                <Link href="/developer" className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-bold text-fg">
                    <FiBox className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="truncate max-w-[140px] sm:max-w-none">{SITE_NAME} — {t("Developer Panel")}</span>
                </Link>
            </div>

            <div className="hidden sm:block relative flex-1 max-w-xs lg:max-w-sm mx-2">
                <div className="relative flex items-center">
                    <FiSearch className="w-3 h-3 text-fg-subtle absolute left-2 pointer-events-none" />
                    <input ref={searchInputRef} type="text" value={searchQuery} onFocus={() => setSearchOpen(true)} onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setSearchOpen(true);
                        setActiveIndex(0);
                    }} onKeyDown={handleSearchKeyDown} placeholder={t("Filter modules...")} aria-label={t("Search allowed modules")} className="w-full pl-7 pr-6 py-1 text-xs border border-border bg-bg text-fg focus:border-primary focus:outline-hidden" />
                    {searchQuery && (<button type="button" onClick={() => {
                        setSearchQuery('');
                        setActiveIndex(0);
                        searchInputRef.current?.focus();
                    }} className="absolute right-1.5 text-fg-subtle hover:text-fg cursor-pointer" aria-label={t("Clear search")}>
                        <FiX className="w-3 h-3" />
                    </button>)}
                </div>
                {renderResultsDropdown()}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
                <button type="button" onClick={() => {
                    setMobileSearchOpen((prev) => {
                        const next = !prev;
                        if (next) {
                            setSearchOpen(true);
                            setTimeout(() => mobileSearchInputRef.current?.focus(), 0);
                        }
                        else {
                            setSearchOpen(false);
                        }
                        return next;
                    });
                }} className="sm:hidden inline-flex items-center justify-center h-7 w-7 border border-border bg-surface text-fg cursor-pointer" title={t("Search allowed modules (Ctrl+K)")} aria-label={t("Search allowed modules")}>
                    <FiSearch className="w-3.5 h-3.5" />
                </button>

                <LanguageSwitcher scope="platform" variant="compact" />
                <button type="button" onClick={toggleTheme} className="inline-flex items-center gap-1 h-7 px-2 border border-border bg-surface-muted text-fg hover:bg-surface-hover text-xs font-medium cursor-pointer" title={`Switch to ${isDark ? 'Light' : 'Dark'} mode`} aria-label={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}>
                    {isDark ? <FiSun className="w-3 h-3" /> : <FiMoon className="w-3 h-3" />}
                    <span className="hidden lg:inline">{isDark ? 'Light' : 'Dark'}</span>
                </button>

                <NotificationBellControl
                    apiUrl={currentUser?.id ? '/api/developer/notifications' : null}
                    room={currentUser?.id ? `developer:${currentUser.id}` : null}
                    socketEvent="developer:notification"
                    storageKey={`dev_${currentUser?.id || 'guest'}`}
                    pageHref="/developer/notifications"
                />

                <Link href="/developer/profile" className="hidden sm:inline-flex items-center gap-1 h-7 px-2 border border-border bg-surface text-fg hover:bg-surface-hover text-xs font-medium" title="My Profile">
                    <FiUser className="w-3 h-3 text-primary shrink-0" />
                    <span className="max-w-[110px] truncate">{currentUser?.name || currentUser?.email || 'Profile'}</span>
                </Link>

                <Link href="/developer/settings" className="inline-flex items-center gap-1 h-7 px-2 border border-border bg-surface text-fg hover:bg-surface-hover text-xs font-medium" title="Settings" aria-label="Settings">
                    <FiSettings className="w-3 h-3" />
                    <span className="hidden md:inline">{t("Settings")}</span>
                </Link>

                <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1 h-7 px-2 border border-secondary-border bg-secondary-soft text-secondary-dark dark:text-secondary-light hover:bg-secondary hover:text-light text-xs font-semibold cursor-pointer" title={t("Log Out")} aria-label={t("Log Out")}>
                    <FiLogOut className="w-3 h-3" />
                    <span className="hidden md:inline">{t("Log Out")}</span>
                </button>
            </div>
        </nav>

        {mobileSearchOpen && (<div className="sm:hidden px-3 pb-2 pt-1 border-t border-border bg-surface">
            <div className="relative flex items-center">
                <FiSearch className="w-3 h-3 text-fg-subtle absolute left-2 pointer-events-none" />
                <input ref={mobileSearchInputRef} type="text" value={searchQuery} onFocus={() => setSearchOpen(true)} onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                    setActiveIndex(0);
                }} onKeyDown={handleSearchKeyDown} placeholder={t("Filter modules...")} aria-label={t("Search allowed modules")} className="w-full pl-7 pr-7 py-1 text-xs border border-border bg-bg text-fg focus:border-primary focus:outline-hidden" />
                <button type="button" onClick={closeSearch} className="absolute right-1.5 text-fg-subtle hover:text-fg cursor-pointer" aria-label={t("Close search")}>
                    <FiX className="w-3 h-3" />
                </button>
                {renderResultsDropdown()}
            </div>
        </div>)}
    </header>);
}
