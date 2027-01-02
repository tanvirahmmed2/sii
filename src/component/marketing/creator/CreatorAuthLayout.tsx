'use client';
import React from 'react';
import Link from 'next/link';
import useTranslation from 'next-translate/useTranslation';

export default function CreatorAuthLayout({
  children,
}: any) {
  const { t } = useTranslation('common');

  return (
    <div data-panel-theme="classic" className="min-h-screen w-full bg-bg-subtle text-fg flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-sm">
        {children}
        <div className="mt-3 text-center text-xs">
          <Link href="/" className="text-fg-muted hover:text-fg hover:underline">
            {t('Home')}
          </Link>
        </div>
      </div>
    </div>
  );
}
