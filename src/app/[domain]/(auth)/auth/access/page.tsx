'use client';
import React from 'react';
import Link from 'next/link';
import { useTenantWebsite } from 'src/component/helper/WebsiteContext';
import useTranslation from 'next-translate/useTranslation';
export default function AccessPortalSelectionPage() {
  const { t } = useTranslation('common');
    const { website, tenantUrl } = useTenantWebsite();
    const accessOptions = [
        {
            title: 'Teacher',
            href: tenantUrl('/auth/access/teacher/login'),
            allowed: website?.is_available_teacher_panel !== false,
        },
        {
            title: 'Control',
            href: tenantUrl('/auth/access/admin/login'),
            allowed: website?.is_available_admin_panel !== false,
        },
        {
            title: 'Officer',
            href: tenantUrl('/auth/access/officer/login'),
            allowed: website?.is_available_officer_panel !== false,
        },
    ].filter((opt) => opt.allowed);
    return (<div className="w-full min-h-screen flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm bg-surface border border-border p-5 space-y-4">
        <h1 className="text-sm font-bold text-fg border-b border-border pb-2">
          {t("Select Access")}
        </h1>

        <div className="space-y-1.5">
          {accessOptions.map((option: any) => (<Link key={option.title} href={option.href} className="flex items-center justify-between px-3 py-2 border border-border bg-bg hover:bg-surface-hover text-xs font-medium text-fg">
              <span>{option.title}</span>
              <span className="text-fg-subtle">&rarr;</span>
            </Link>))}
        </div>

        <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
          <Link href={tenantUrl('/auth')} className="text-fg-muted hover:text-fg hover:underline">
            {t("Back")}
          </Link>
          <Link href={tenantUrl('/')} className="text-fg-muted hover:text-fg hover:underline">
            {t("Home")}
          </Link>
        </div>
      </div>
    </div>);
}
