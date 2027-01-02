'use client';
import React, { useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import useTranslation from 'next-translate/useTranslation';
import { TenantWebsiteContext } from 'src/component/helper/WebsiteContext';
const sharedTeacherRoleInFlight = new Map<string, Promise<any>>();
const sharedTeacherRoleCache = new Map<string, { data: any; ts: number }>();
const TEACHER_ROLE_TTL_MS = 60_000;

const Sidebar = () => {
    const { t } = useTranslation('common');
    const pathname = usePathname();
    const { teacherSidebar, setTeacherSidebar, tenantUrl, getApiEndpoint } = useContext<any>(TenantWebsiteContext);
    const [isClubAdmin, setIsClubAdmin] = useState<any>(false);
    const [isHallProvost, setIsHallProvost] = useState<boolean>(false);
    const [isAcademicHead, setIsAcademicHead] = useState<boolean>(false);
    const [academicHeadLabel, setAcademicHeadLabel] = useState<string>('');
    const [clubDropdownOpen, setClubDropdownOpen] = useState<any>(false);
    const [headDropdownOpen, setHeadDropdownOpen] = useState<boolean>(false);
    useEffect(() => {
        let cancelled = false;
        const cacheKey = getApiEndpoint('teacher');
        const apply = (roles: any) => {
            if (cancelled || !roles) return;
            setIsClubAdmin(Boolean(roles.isClubAdmin));
            setIsHallProvost(Boolean(roles.isHallProvost));
            setIsAcademicHead(Boolean(roles.isAcademicHead));
            setAcademicHeadLabel(roles.academicHeadLabel || '');
        };
        const cached = sharedTeacherRoleCache.get(cacheKey);
        if (cached && Date.now() - cached.ts < TEACHER_ROLE_TTL_MS) {
            apply(cached.data);
            return () => { cancelled = true; };
        }
        let promise = sharedTeacherRoleInFlight.get(cacheKey);
        if (!promise) {
            promise = (async () => {
                const [clubRes, provostRes, headRes] = await Promise.all([
                    fetch(getApiEndpoint('teacher/clubs')).catch(() => null),
                    fetch(getApiEndpoint('teacher/hostels?check=1')).catch(() => null),
                    fetch(getApiEndpoint('teacher/me')).catch(() => null),
                ]);
                let nextClub = false;
                let nextProvost = false;
                let nextHead = false;
                let nextLabel = '';
                if (clubRes && clubRes.ok) {
                    const cData = await clubRes.json().catch(() => ({}));
                    if (cData?.success && (cData?.isClubAdmin || cData?.payload?.isClubAdmin || cData?.paylod?.isClubAdmin)) {
                        nextClub = true;
                    }
                }
                if (provostRes && provostRes.ok) {
                    const pData = await provostRes.json().catch(() => ({}));
                    if (pData?.isProvost) nextProvost = true;
                }
                if (headRes && headRes.ok) {
                    const hData = await headRes.json().catch(() => ({}));
                    if (hData?.isAcademicHead) {
                        nextHead = true;
                        nextLabel = hData?.academicHeadScope?.primaryLabel || '';
                    }
                }
                const roles = { isClubAdmin: nextClub, isHallProvost: nextProvost, isAcademicHead: nextHead, academicHeadLabel: nextLabel };
                sharedTeacherRoleCache.set(cacheKey, { data: roles, ts: Date.now() });
                return roles;
            })().finally(() => {
                sharedTeacherRoleInFlight.delete(cacheKey);
            });
            sharedTeacherRoleInFlight.set(cacheKey, promise);
        }
        promise.then(apply).catch(() => {});
        return () => { cancelled = true; };
    }, [getApiEndpoint]);
    useEffect(() => {
        if (pathname.includes('/teacher/clubs')) {
            setClubDropdownOpen(true);
        }
        if (pathname.includes('/teacher/academic-head')) {
            setHeadDropdownOpen(true);
        }
    }, [pathname]);
    const teacherLinks = [
        { label: 'Dashboard', href: '/teacher' },
        { label: 'Classrooms', href: '/teacher/classrooms' },
        { label: 'Live Classes', href: '/teacher/live-classes' },
        { label: 'Exams', href: '/teacher/exams' },
        { label: 'Schedule', href: '/teacher/schedule' },
        { label: 'Attendance', href: '/teacher/attendance' },
        { label: 'Rollcall', href: '/teacher/attendance/record' },
        { label: 'Subjects', href: '/teacher/subjects' },
        { label: 'Marks', href: '/teacher/marks' },
        { label: 'Courses', href: '/teacher/courses' },
        { label: 'Contents', href: '/teacher/courses/contents' },
        { label: 'Discussions', href: '/teacher/courses/chat' },
        { label: 'Leaves', href: '/teacher/leaves' },
        { label: 'Library', href: '/teacher/library' },
        ...(isHallProvost ? [{ label: 'Hostels (Provost)', href: '/teacher/hostels' }] : []),
        { label: 'Salary', href: '/teacher/salary' },
        { label: 'Notices', href: '/teacher/notices' },
        { label: 'IDCard', href: '/teacher/id-card' },
        { label: 'Profile', href: '/teacher/profile' },
    ];
    const clubSubLinks = [
        { label: 'Overview', href: '/teacher/clubs' },
        { label: 'Notices', href: '/teacher/clubs/notice' },
        { label: 'Members', href: '/teacher/clubs/members' },
        { label: 'News', href: '/teacher/clubs/news' },
    ];
    const academicHeadSubLinks = [
        { label: 'Overview', href: '/teacher/academic-head' },
        { label: 'Class Routines', href: '/teacher/academic-head/routines' },
        { label: 'Classrooms', href: '/teacher/academic-head/classrooms' },
        { label: 'Students Info', href: '/teacher/academic-head/students' },
        { label: 'Student Enrollment', href: '/teacher/academic-head/enrollment' },
        { label: 'Admission Modules', href: '/teacher/academic-head/admissions' },
        { label: 'Exams', href: '/teacher/academic-head/exams' },
        { label: 'Results & Mark Sheets', href: '/teacher/academic-head/results' },
        { label: 'Fee Payments', href: '/teacher/academic-head/payments' },
        { label: 'Announcements', href: '/teacher/academic-head/announcements' },
    ];
    useEffect(() => {
        setTeacherSidebar(false);
    }, [pathname, setTeacherSidebar]);
    useEffect(() => {
        if (!teacherSidebar) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setTeacherSidebar(false);
        };
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [teacherSidebar, setTeacherSidebar]);
    return (<>
      {teacherSidebar && (<div className="fixed inset-0 top-11 bg-dark/50 z-30 md:hidden" onClick={() => setTeacherSidebar(false)}/>)}

      <aside className={`fixed md:sticky top-11 left-0 z-30 h-[calc(100dvh-2.75rem)] max-h-[calc(100dvh-2.75rem)] w-[200px] shrink-0 bg-surface border-r border-border flex flex-col justify-between overflow-hidden md:translate-x-0 ${teacherSidebar ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-2 space-y-1">
          <p className="text-[10px] font-bold text-fg-subtle uppercase px-2 pt-1 pb-1 border-b border-border">
            {t('Teacher')}
          </p>

          <nav className="flex flex-col">
            {teacherLinks.map((link: any) => {
            const target = tenantUrl(link.href);
            const isRoot = link.href === '/teacher';
            const isActive = pathname === target || pathname === link.href || (!isRoot && (pathname?.startsWith(`${target}/`) || pathname?.startsWith(`${link.href}/`)));
            return (<Link key={link.href} href={target} onClick={() => setTeacherSidebar(false)} className={`px-2 py-1.5 text-xs block truncate ${isActive
                    ? 'bg-primary text-light font-semibold'
                    : 'text-fg-muted hover:bg-surface-hover hover:text-fg font-medium'}`}>
                  {t(link.label)}
                </Link>);
        })}

            {isClubAdmin && (<div className="flex flex-col pt-1 border-t border-border mt-1">
                <button type="button" onClick={() => setClubDropdownOpen(!clubDropdownOpen)} className="flex items-center justify-between w-full px-2 py-1.5 text-xs font-semibold text-fg hover:bg-surface-hover cursor-pointer">
                  <span>{t('Clubs')}</span>
                  <span className="text-[10px] text-fg-subtle font-mono">
                    {clubDropdownOpen ? '−' : '+'}
                  </span>
                </button>

                {clubDropdownOpen && (<div className="flex flex-col pl-2 border-l border-border ml-1.5 py-0.5">
                    {clubSubLinks.map((sub: any) => {
                    const target = tenantUrl(sub.href);
                    const isSubActive = pathname === target || pathname === sub.href || (sub.href !== '/teacher/clubs' && pathname?.startsWith(`${target}/`));
                    return (<Link key={sub.href} href={target} onClick={() => setTeacherSidebar(false)} className={`px-2 py-1 text-[11.5px] block truncate ${isSubActive
                            ? 'bg-primary text-light font-semibold'
                            : 'text-fg-muted hover:text-fg hover:bg-surface-hover'}`}>
                          {t(sub.label)}
                        </Link>);
                })}
                  </div>)}
              </div>)}

            {isAcademicHead && (<div className="flex flex-col pt-1 border-t border-border mt-1">
                <button type="button" onClick={() => setHeadDropdownOpen(!headDropdownOpen)} className="flex items-center justify-between w-full px-2 py-1.5 text-xs font-semibold text-fg hover:bg-surface-hover cursor-pointer">
                  <span className="truncate">{academicHeadLabel ? `${academicHeadLabel} ${t('Head')}` : t('Academic Head')}</span>
                  <span className="text-[10px] text-fg-subtle font-mono">
                    {headDropdownOpen ? '−' : '+'}
                  </span>
                </button>

                {headDropdownOpen && (<div className="flex flex-col pl-2 border-l border-border ml-1.5 py-0.5">
                    {academicHeadSubLinks.map((sub: any) => {
                    const target = tenantUrl(sub.href);
                    const isSubActive = pathname === target || pathname === sub.href || (sub.href !== '/teacher/academic-head' && pathname?.startsWith(`${target}/`));
                    return (<Link key={sub.href} href={target} onClick={() => setTeacherSidebar(false)} className={`px-2 py-1 text-[11.5px] block truncate ${isSubActive
                            ? 'bg-primary text-light font-semibold'
                            : 'text-fg-muted hover:text-fg hover:bg-surface-hover'}`}>
                          {t(sub.label)}
                        </Link>);
                })}
                  </div>)}
              </div>)}
          </nav>
        </div>

        <div className="p-2 border-t border-border bg-surface-muted shrink-0">
          <Link href={tenantUrl('/')} className="inline-flex items-center justify-center w-full h-7 border border-border bg-surface text-fg hover:bg-surface-hover text-xs font-medium">
            {t('Portal')}
          </Link>
        </div>
      </aside>
    </>);
};
export default Sidebar;
