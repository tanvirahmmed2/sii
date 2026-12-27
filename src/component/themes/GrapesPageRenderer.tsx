'use client';
import React, { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { GrapesRender } from 'src/lib/grapesjs/GrapesRender';
import { hasLayoutContent, toGrapesDocument } from 'src/lib/grapesjs/converter';
import { PuckDataShape } from 'src/lib/themes/types';
import { DEFAULT_STARTER_SIDEBAR_DATA } from 'src/lib/themes/presets';
import { TenantRouteParamsProvider } from './TenantRouteParamsContext';
import { CardRecordContext } from './CardRecordContext';
import { registerStoredCardRenderer } from './cardBridge';

export function GrapesPageRenderer({
  data,
  routeParams,
  initialDataMap,
}: {
  data: PuckDataShape | Record<string, any> | any;
  routeParams?: Record<string, string>;
  initialDataMap?: Record<string, any>;
}) {
  return (
    <TenantRouteParamsProvider params={routeParams}>
      <div className="w-full flex-1 flex flex-col">
        <GrapesRender data={data} routeParams={routeParams} initialDataMap={initialDataMap} />
      </div>
    </TenantRouteParamsProvider>
  );
}

// Keep alias export so existing page imports work seamlessly
export const PuckPageRenderer = GrapesPageRenderer;

export function ThemedNavbarRenderer({ data }: { data: PuckDataShape | any }) {
  return <GrapesRender data={data} />;
}

export function ThemedFooterRenderer({ data }: { data: PuckDataShape | any }) {
  return <GrapesRender data={data} />;
}

export function ThemedSidebarRenderer({
  data,
  isOpen,
  onClose,
}: {
  data: PuckDataShape | any;
  isOpen: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();

  useEffect(() => {
    if (isOpen) onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const effectiveData = hasLayoutContent(data) ? data : DEFAULT_STARTER_SIDEBAR_DATA;
  const doc = toGrapesDocument(effectiveData);
  const position: 'left' | 'right' = /data-position\s*=\s*"left"/i.test(doc.html || '') ? 'left' : 'right';

  return (
    <div className={`fixed inset-0 z-50 flex ${position === 'left' ? 'justify-start' : 'justify-end'}`}>
      <div
        className="fixed inset-0 bg-dark/60 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={`relative z-10 h-dvh max-h-dvh w-80 max-w-[88vw] shadow-2xl flex flex-col overflow-hidden bg-surface text-fg ${
          position === 'left' ? 'border-r border-border' : 'border-l border-border'
        }`}
      >
        <div className="w-full flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col">
          <GrapesRender data={effectiveData} onCloseDrawer={onClose} />
        </div>
      </div>
    </div>
  );
}

export function ThemedCardRenderer({
  cardKey,
  data,
  record,
  linkHref,
  isSamplePreview = false,
  className = '',
}: {
  cardKey: string;
  data: PuckDataShape | any;
  record: Record<string, any> | null;
  linkHref?: string;
  isSamplePreview?: boolean;
  className?: string;
}) {
  return (
    <CardRecordContext.Provider value={{ cardKey, record, linkHref, isSamplePreview }}>
      <div className={`w-full h-full ${className}`}>
        <GrapesRender data={data} />
      </div>
    </CardRecordContext.Provider>
  );
}

registerStoredCardRenderer(({ cardKey, card, record, linkHref, className }) => (
  <ThemedCardRenderer
    cardKey={cardKey}
    data={card.puck_data}
    record={record}
    linkHref={linkHref}
    className={className}
  />
));
