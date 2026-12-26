'use client';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import NextLink from 'next/link';
import {
  FiArrowRight,
  FiAward,
  FiBookOpen,
  FiCalendar,
  FiChevronDown,
  FiDownload,
  FiExternalLink,
  FiFileText,
  FiGlobe,
  FiHome,
  FiLayers,
  FiMail,
  FiMapPin,
  FiMenu,
  FiMoon,
  FiPhone,
  FiSearch,
  FiShield,
  FiStar,
  FiSun,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import { ComponentConfig } from 'src/lib/craft/types';
import { sanitizeSafeUrl } from 'src/lib/themes/validation';
import { TenantWebsiteContext } from 'src/component/helper/WebsiteContext';
import { useTenantTheme } from 'src/component/themes/TenantThemeContext';
import { useSafeHomeRouteParams } from 'src/component/themes/TenantRouteParamsContext';
import { fetchTenantPublicApiCached } from 'src/lib/themes/liveApiFetchCache';
import { SCHOOL_NAME } from 'src/lib/database/secret';
import { CARD_DOCUMENT_PRIMITIVES } from './CardDocumentPrimitives';

/* -------------------------------------------------------------------------- */
/* Data Binding Context                                                       */
/* -------------------------------------------------------------------------- */

const DataItemContext = createContext<{ item: Record<string, any> | null }>({ item: null });

export function useDataItem() {
  return useContext(DataItemContext).item;
}

function getNestedValue(obj: any, path: string): any {
  if (!obj || !path) return undefined;
  const parts = String(path).trim().split('.').filter(Boolean);
  let cur = obj;
  for (const part of parts) {
    if (cur === null || cur === undefined) return undefined;
    if (typeof cur === 'object' && part in cur) cur = cur[part];
    else return undefined;
  }
  return cur;
}

function interpolateItemString(template: string, item: Record<string, any> | null): string {
  if (!template) return '';
  if (!item) return template;
  return String(template).replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_m, key) => {
    const val = getNestedValue(item, key);
    return val === null || val === undefined ? '' : String(val);
  });
}

function interpolateParams(raw: string, params: Record<string, string>): string {
  return String(raw || '').replace(/\{\{\s*params\.([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key) =>
    encodeURIComponent(String(params?.[key] ?? ''))
  );
}

function formatFieldVal(val: any, dateFormat?: string): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  if (dateFormat && typeof val === 'string') {
    const d = new Date(val);
    if (!Number.isNaN(d.getTime())) {
      if (dateFormat === 'iso') return d.toISOString().slice(0, 10);
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }
  if (typeof val === 'object') return JSON.stringify(val);
  return String(val);
}

function useSafeWebsiteCtx() {
  return useContext<any>(TenantWebsiteContext) || {};
}

function resolveTenantHref(rawHref: string, tenantUrl?: (p: string) => string): string {
  const safe = sanitizeSafeUrl(rawHref, '#');
  if (!safe || safe === '#' || safe.startsWith('http://') || safe.startsWith('https://') || safe.startsWith('mailto:') || safe.startsWith('tel:')) {
    return safe || '#';
  }
  return typeof tenantUrl === 'function' ? tenantUrl(safe) : safe;
}

function extractListFromPayload(payload: any): any[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.items)) return payload.items;
  for (const key of ['notices', 'events', 'news', 'courses', 'teachers', 'awards', 'clubs', 'departments', 'classes', 'officers', 'board_members', 'alumni', 'faqs', 'policies', 'facilities', 'hostels', 'gallery', 'abouts', 'histories', 'missions', 'visions', 'milestones', 'collaborations', 'expenses', 'heads']) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

const ICON_MAP: Record<string, React.ComponentType<{ className?: string; style?: React.CSSProperties }>> = {
  award: FiAward,
  book: FiBookOpen,
  calendar: FiCalendar,
  file: FiFileText,
  globe: FiGlobe,
  home: FiHome,
  layers: FiLayers,
  mail: FiMail,
  mapPin: FiMapPin,
  phone: FiPhone,
  shield: FiShield,
  star: FiStar,
  users: FiUsers,
  arrowRight: FiArrowRight,
  download: FiDownload,
  externalLink: FiExternalLink,
};

/* -------------------------------------------------------------------------- */
/* Layout & Structure Primitives                                              */
/* -------------------------------------------------------------------------- */

export const Container: ComponentConfig<any> = {
  label: 'Container',
  fields: {
    maxWidth: {
      type: 'select',
      label: 'Max Width',
      options: [
        { label: 'Full (100%)', value: 'w-full' },
        { label: 'XL (1280px)', value: 'max-w-7xl mx-auto w-full' },
        { label: 'LG (1024px)', value: 'max-w-5xl mx-auto w-full' },
        { label: 'MD (896px)', value: 'max-w-4xl mx-auto w-full' },
        { label: 'SM (768px)', value: 'max-w-3xl mx-auto w-full' },
      ],
    },
    paddingClass: { type: 'text', label: 'Padding Classes' },
    className: { type: 'text', label: 'Extra CSS Classes' },
    content: { type: 'slot' },
  },
  defaultProps: {
    maxWidth: 'max-w-7xl mx-auto w-full',
    paddingClass: 'px-4 sm:px-6 lg:px-8',
    className: '',
    content: [],
  },
  render: ({ maxWidth, paddingClass, className, content: Content }) => (
    <div className={`${maxWidth || 'max-w-7xl mx-auto w-full'} ${paddingClass || ''} ${className || ''}`.trim()}>
      {typeof Content === 'function' ? <Content /> : null}
    </div>
  ),
};

export const Section: ComponentConfig<any> = {
  label: 'Section',
  fields: {
    anchorId: { type: 'text', label: 'Anchor ID' },
    paddingClass: { type: 'text', label: 'Padding Classes' },
    bgClass: { type: 'text', label: 'Background Classes' },
    borderClass: { type: 'text', label: 'Border Classes' },
    className: { type: 'text', label: 'Extra CSS Classes' },
    content: { type: 'slot' },
  },
  defaultProps: {
    anchorId: '',
    paddingClass: 'py-12 sm:py-16',
    bgClass: 'bg-transparent',
    borderClass: '',
    className: '',
    content: [],
  },
  render: ({ anchorId, paddingClass, bgClass, borderClass, className, content: Content }) => (
    <section
      id={anchorId || undefined}
      className={`w-full min-w-0 ${paddingClass || ''} ${bgClass || ''} ${borderClass || ''} ${className || ''}`.trim()}
    >
      {typeof Content === 'function' ? <Content /> : null}
    </section>
  ),
};

export const FlexBox: ComponentConfig<any> = {
  label: 'FlexBox',
  fields: {
    direction: {
      type: 'select',
      label: 'Direction',
      options: [
        { label: 'Row', value: 'flex-row' },
        { label: 'Column', value: 'flex-col' },
        { label: 'Col → Row (md)', value: 'flex-col md:flex-row' },
        { label: 'Row → Col (md)', value: 'flex-row md:flex-col' },
      ],
    },
    justify: {
      type: 'select',
      label: 'Justify',
      options: [
        { label: 'Start', value: 'justify-start' },
        { label: 'Center', value: 'justify-center' },
        { label: 'End', value: 'justify-end' },
        { label: 'Between', value: 'justify-between' },
      ],
    },
    align: {
      type: 'select',
      label: 'Align Items',
      options: [
        { label: 'Stretch', value: 'items-stretch' },
        { label: 'Start', value: 'items-start' },
        { label: 'Center', value: 'items-center' },
        { label: 'End', value: 'items-end' },
      ],
    },
    wrap: {
      type: 'radio',
      label: 'Wrap',
      options: [
        { label: 'Wrap', value: 'flex-wrap' },
        { label: 'No Wrap', value: 'flex-nowrap' },
      ],
    },
    gapClass: { type: 'text', label: 'Gap Class' },
    className: { type: 'text', label: 'Extra CSS Classes' },
    content: { type: 'slot' },
  },
  defaultProps: {
    direction: 'flex-col md:flex-row',
    justify: 'justify-between',
    align: 'items-center',
    wrap: 'flex-wrap',
    gapClass: 'gap-4',
    className: '',
    content: [],
  },
  render: ({ direction, justify, align, wrap, gapClass, className, content: Content }) => (
    <div className={`flex min-w-0 ${direction || 'flex-row'} ${justify || ''} ${align || ''} ${wrap || ''} ${gapClass || ''} ${className || ''}`.trim()}>
      {typeof Content === 'function' ? <Content /> : null}
    </div>
  ),
};

export const GridBox: ComponentConfig<any> = {
  label: 'GridBox',
  fields: {
    columns: {
      type: 'select',
      label: 'Grid Columns',
      options: [
        { label: '1 Col', value: 'grid-cols-1' },
        { label: '2 Cols (responsive)', value: 'grid-cols-1 md:grid-cols-2' },
        { label: '3 Cols (responsive)', value: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' },
        { label: '4 Cols (responsive)', value: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' },
        { label: 'Asymmetric 2/3 + 1/3', value: 'grid-cols-1 lg:grid-cols-3' },
      ],
    },
    gapClass: { type: 'text', label: 'Gap Class' },
    className: { type: 'text', label: 'Extra CSS Classes' },
    content: { type: 'slot' },
  },
  defaultProps: {
    columns: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    gapClass: 'gap-5',
    className: '',
    content: [],
  },
  render: ({ columns, gapClass, className, content: Content }) => (
    <div className={`grid min-w-0 ${columns || 'grid-cols-1 md:grid-cols-2'} ${gapClass || 'gap-5'} ${className || ''}`.trim()}>
      {typeof Content === 'function' ? <Content /> : null}
    </div>
  ),
};

export const Divider: ComponentConfig<any> = {
  label: 'Divider',
  fields: {
    className: { type: 'text', label: 'Divider Classes' },
  },
  defaultProps: {
    className: 'w-full border-t border-border my-6',
  },
  render: ({ className }) => <hr className={className || 'w-full border-t border-border my-6'} />,
};

export const Spacer: ComponentConfig<any> = {
  label: 'Spacer',
  fields: {
    height: { type: 'text', label: 'Height (e.g. 24px or 2rem)' },
  },
  defaultProps: { height: '24px' },
  render: ({ height }) => <div style={{ height: height || '24px' }} className="w-full shrink-0" aria-hidden="true" />,
};

/* -------------------------------------------------------------------------- */
/* Content & Media Primitives                                                 */
/* -------------------------------------------------------------------------- */

export const Heading: ComponentConfig<any> = {
  label: 'Heading',
  fields: {
    text: { type: 'text', label: 'Text' },
    level: {
      type: 'select',
      label: 'Tag Level',
      options: [
        { label: 'H1', value: 'h1' },
        { label: 'H2', value: 'h2' },
        { label: 'H3', value: 'h3' },
        { label: 'H4', value: 'h4' },
      ],
    },
    className: { type: 'text', label: 'CSS Classes' },
  },
  defaultProps: {
    text: 'Section Heading',
    level: 'h2',
    className: 'text-2xl sm:text-3xl font-bold tracking-tight text-fg',
  },
  render: ({ text, level, className }) => {
    const item = useDataItem();
    const resolved = interpolateItemString(String(text || ''), item);
    const Tag = (['h1', 'h2', 'h3', 'h4'].includes(level) ? level : 'h2') as any;
    return <Tag className={className || 'text-2xl font-bold text-fg'}>{resolved}</Tag>;
  },
};

export const Text: ComponentConfig<any> = {
  label: 'Text',
  fields: {
    text: { type: 'textarea', label: 'Content' },
    as: {
      type: 'select',
      label: 'HTML Tag',
      options: [
        { label: 'Paragraph (p)', value: 'p' },
        { label: 'Span', value: 'span' },
        { label: 'Div', value: 'div' },
      ],
    },
    className: { type: 'text', label: 'CSS Classes' },
  },
  defaultProps: {
    text: 'Editable text content',
    as: 'p',
    className: 'text-sm text-fg-muted leading-relaxed',
  },
  render: ({ text, as, className }) => {
    const item = useDataItem();
    const resolved = interpolateItemString(String(text || ''), item);
    const Tag = (as === 'span' || as === 'div' ? as : 'p') as any;
    return <Tag className={className || 'text-sm text-fg-muted leading-relaxed'}>{resolved}</Tag>;
  },
};

export const Button: ComponentConfig<any> = {
  label: 'Button',
  fields: {
    label: { type: 'text', label: 'Label' },
    href: { type: 'text', label: 'Link URL' },
    variant: {
      type: 'select',
      label: 'Variant',
      options: [
        { label: 'Primary', value: 'primary' },
        { label: 'Secondary', value: 'secondary' },
        { label: 'Outline', value: 'outline' },
        { label: 'Ghost', value: 'ghost' },
      ],
    },
    size: {
      type: 'select',
      label: 'Size',
      options: [
        { label: 'Small', value: 'sm' },
        { label: 'Medium', value: 'md' },
        { label: 'Large', value: 'lg' },
      ],
    },
    className: { type: 'text', label: 'Extra CSS Classes' },
  },
  defaultProps: {
    label: 'Learn More',
    href: '#',
    variant: 'primary',
    size: 'md',
    className: '',
  },
  render: ({ label, href, variant, size, className }) => {
    const { tenantUrl } = useSafeWebsiteCtx();
    const item = useDataItem();
    const resolvedHref = resolveTenantHref(interpolateItemString(String(href || '#'), item), tenantUrl);
    const resolvedLabel = interpolateItemString(String(label || ''), item);
    const variantCls =
      variant === 'secondary'
        ? 'bg-secondary text-light hover:opacity-90'
        : variant === 'outline'
          ? 'border border-border bg-surface text-fg hover:bg-surface-hover'
          : variant === 'ghost'
            ? 'text-fg hover:bg-surface-muted'
            : 'bg-primary text-light hover:opacity-90';
    const sizeCls =
      size === 'sm' ? 'px-3 py-1.5 text-xs' : size === 'lg' ? 'px-6 py-3 text-sm' : 'px-4 py-2 text-xs sm:text-sm';
    return (
      <NextLink
        href={resolvedHref}
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-all whitespace-nowrap ${variantCls} ${sizeCls} ${className || ''}`.trim()}
      >
        {resolvedLabel}
      </NextLink>
    );
  },
};

export const Link: ComponentConfig<any> = {
  label: 'Link',
  fields: {
    label: { type: 'text', label: 'Text (if no child blocks)' },
    href: { type: 'text', label: 'URL' },
    openInNewTab: {
      type: 'radio',
      label: 'Target',
      options: [
        { label: 'Same Tab', value: 'no' },
        { label: 'New Tab', value: 'yes' },
      ],
    },
    className: { type: 'text', label: 'CSS Classes' },
    content: { type: 'slot' },
  },
  defaultProps: {
    label: 'Read more',
    href: '#',
    openInNewTab: 'no',
    className: 'text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1',
    content: [],
  },
  render: ({ label, href, openInNewTab, className, content: Content }) => {
    const { tenantUrl } = useSafeWebsiteCtx();
    const item = useDataItem();
    const resolvedHref = resolveTenantHref(interpolateItemString(String(href || '#'), item), tenantUrl);
    const resolvedLabel = interpolateItemString(String(label || ''), item);
    return (
      <NextLink
        href={resolvedHref}
        target={openInNewTab === 'yes' ? '_blank' : undefined}
        rel={openInNewTab === 'yes' ? 'noopener noreferrer' : undefined}
        className={className || 'text-xs font-semibold text-primary hover:underline'}
      >
        {typeof Content === 'function' && resolvedLabel === '' ? <Content /> : resolvedLabel}
      </NextLink>
    );
  },
};

export const Image: ComponentConfig<any> = {
  label: 'Image',
  fields: {
    src: { type: 'text', label: 'Image URL (or {{ field }})' },
    alt: { type: 'text', label: 'Alt Text' },
    className: { type: 'text', label: 'CSS Classes' },
  },
  defaultProps: {
    src: '',
    alt: 'Campus media',
    className: 'w-full h-56 object-cover rounded-xl border border-border bg-bg-subtle',
  },
  render: ({ src, alt, className }) => {
    const item = useDataItem();
    const raw = interpolateItemString(String(src || ''), item);
    const safe = sanitizeSafeUrl(raw, '', { allowDataImage: true });
    if (!safe) {
      return (
        <div className={`${className || 'w-full h-48 rounded-xl border border-border'} flex items-center justify-center bg-surface-muted text-fg-subtle text-xs`}>
          {alt || 'Image'}
        </div>
      );
    }
    return <img src={safe} alt={interpolateItemString(String(alt || ''), item)} className={className || 'w-full h-auto rounded-xl object-cover'} loading="lazy" />;
  },
};

export const Badge: ComponentConfig<any> = {
  label: 'Badge',
  fields: {
    label: { type: 'text', label: 'Label' },
    variant: {
      type: 'select',
      label: 'Variant',
      options: [
        { label: 'Primary', value: 'primary' },
        { label: 'Secondary', value: 'secondary' },
        { label: 'Neutral', value: 'neutral' },
      ],
    },
    className: { type: 'text', label: 'Extra CSS Classes' },
  },
  defaultProps: {
    label: 'Notice',
    variant: 'primary',
    className: '',
  },
  render: ({ label, variant, className }) => {
    const item = useDataItem();
    const resolved = interpolateItemString(String(label || ''), item);
    const cls =
      variant === 'secondary'
        ? 'bg-secondary-soft text-secondary border-secondary-border'
        : variant === 'neutral'
          ? 'bg-surface-muted text-fg-muted border-border'
          : 'bg-primary-soft text-primary border-primary-border';
    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold tracking-wide ${cls} ${className || ''}`.trim()}>
        {resolved}
      </span>
    );
  },
};

export const Icon: ComponentConfig<any> = {
  label: 'Icon',
  fields: {
    name: {
      type: 'select',
      label: 'Icon',
      options: Object.keys(ICON_MAP).map((k) => ({ label: k, value: k })),
    },
    sizeClass: { type: 'text', label: 'Size & Color Classes' },
  },
  defaultProps: {
    name: 'star',
    sizeClass: 'w-5 h-5 text-primary',
  },
  render: ({ name, sizeClass }) => {
    const Comp = ICON_MAP[name] || FiStar;
    return <Comp className={sizeClass || 'w-5 h-5 text-primary'} />;
  },
};

/* -------------------------------------------------------------------------- */
/* Dynamic Data Binding Primitives                                            */
/* -------------------------------------------------------------------------- */

export const DynamicList: ComponentConfig<any> = {
  label: 'DynamicList',
  fields: {
    endpoint: { type: 'text', label: 'API Endpoint (e.g. home/notices)' },
    limit: { type: 'number', label: 'Limit' },
    sort: {
      type: 'select',
      label: 'Sort Order',
      options: [
        { label: 'Newest First (desc)', value: 'desc' },
        { label: 'Oldest First (asc)', value: 'asc' },
      ],
    },
    searchEnabled: {
      type: 'radio',
      label: 'Show Search Filter',
      options: [
        { label: 'No', value: 'no' },
        { label: 'Yes', value: 'yes' },
      ],
    },
    searchPlaceholder: { type: 'text', label: 'Search Placeholder' },
    layoutClass: { type: 'text', label: 'Grid / Flex Container Classes' },
    itemClassName: { type: 'text', label: 'Item Card Wrapper Classes' },
    emptyText: { type: 'text', label: 'Empty State Text' },
    itemTemplate: { type: 'slot' },
  },
  defaultProps: {
    endpoint: 'home/notices',
    limit: 6,
    sort: 'desc',
    searchEnabled: 'no',
    searchPlaceholder: 'Search records...',
    layoutClass: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5',
    itemClassName: 'rounded-xl border border-border bg-surface p-5 flex flex-col gap-2 min-w-0',
    emptyText: 'No records available right now.',
    itemTemplate: [],
  },
  render: ({
    endpoint,
    limit,
    sort,
    searchEnabled,
    searchPlaceholder,
    layoutClass,
    itemClassName,
    emptyText,
    itemTemplate: ItemTemplate,
    puck,
  }) => {
    const { getApiEndpoint } = useSafeWebsiteCtx();
    const routeParams = useSafeHomeRouteParams();
    const [items, setItems] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [queryText, setQueryText] = useState('');

    const resolvedEndpoint = useMemo(() => {
      const base = interpolateParams(String(endpoint || 'home/notices').replace(/^\/+/, ''), routeParams || {});
      const sep = base.includes('?') ? '&' : '?';
      const qs = new URLSearchParams();
      if (limit) qs.set('limit', String(limit));
      if (sort) qs.set('sort', String(sort));
      const fullPath = `${base}${qs.toString() ? `${sep}${qs.toString()}` : ''}`;
      return typeof getApiEndpoint === 'function' ? getApiEndpoint(fullPath) : `/api/preview/${fullPath}`;
    }, [endpoint, limit, sort, getApiEndpoint, routeParams]);

    useEffect(() => {
      let alive = true;
      setLoading(true);
      fetchTenantPublicApiCached(resolvedEndpoint)
        .then((payload) => {
          if (!alive) return;
          setItems(extractListFromPayload(payload));
        })
        .catch(() => {
          if (!alive) return;
          setItems([]);
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
      return () => {
        alive = false;
      };
    }, [resolvedEndpoint]);

    const filtered = useMemo(() => {
      const q = queryText.trim().toLowerCase();
      if (!q) return items;
      return items.filter((it) => JSON.stringify(it || {}).toLowerCase().includes(q));
    }, [items, queryText]);

    const isEditing = Boolean(puck?.isEditing);
    const displayItems = isEditing && filtered.length === 0 ? [{}] : filtered;

    return (
      <div className="w-full space-y-4 min-w-0">
        {searchEnabled === 'yes' && (
          <div className="relative max-w-sm">
            <FiSearch className="w-4 h-4 text-fg-subtle absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder={searchPlaceholder || 'Search records...'}
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-border bg-surface text-fg text-xs focus:outline-none focus:border-primary"
            />
          </div>
        )}

        {loading && !isEditing ? (
          <div className={layoutClass || 'grid grid-cols-1 md:grid-cols-3 gap-4'}>
            {[1, 2, 3].map((k) => (
              <div key={k} className="h-28 rounded-xl border border-border bg-surface-muted animate-pulse" />
            ))}
          </div>
        ) : displayItems.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-8 text-center text-xs text-fg-muted">
            {emptyText || 'No records available right now.'}
          </div>
        ) : (
          <div className={layoutClass || 'grid grid-cols-1 md:grid-cols-3 gap-5'}>
            {displayItems.map((record, idx) => (
              <DataItemContext.Provider key={record?.id ?? idx} value={{ item: record }}>
                <div className={itemClassName || 'rounded-xl border border-border bg-surface p-5 min-w-0'}>
                  {typeof ItemTemplate === 'function' ? <ItemTemplate /> : null}
                </div>
              </DataItemContext.Provider>
            ))}
          </div>
        )}
      </div>
    );
  },
};

export const DataLoop = DynamicList;
export const DataList = DynamicList;

export const DynamicField: ComponentConfig<any> = {
  label: 'DynamicField',
  fields: {
    endpoint: { type: 'text', label: 'Standalone Endpoint (optional, for detail pages)' },
    field: { type: 'text', label: 'Field Key (e.g. title, description, file_url)' },
    renderAs: {
      type: 'select',
      label: 'Render As',
      options: [
        { label: 'Text', value: 'text' },
        { label: 'Heading (H2)', value: 'heading' },
        { label: 'Badge', value: 'badge' },
        { label: 'Image', value: 'image' },
        { label: 'Link', value: 'link' },
        { label: 'PDF Preview & Download', value: 'pdf' },
      ],
    },
    prefix: { type: 'text', label: 'Prefix' },
    suffix: { type: 'text', label: 'Suffix' },
    fallback: { type: 'text', label: 'Fallback Value' },
    dateFormat: {
      type: 'select',
      label: 'Date Format',
      options: [
        { label: 'None', value: '' },
        { label: 'Readable (Dec 27, 2026)', value: 'short' },
        { label: 'ISO (2026-12-27)', value: 'iso' },
      ],
    },
    hrefTemplate: { type: 'text', label: 'Link URL Template (e.g. /notices/{{slug}})' },
    className: { type: 'text', label: 'CSS Classes' },
  },
  defaultProps: {
    endpoint: '',
    field: 'title',
    renderAs: 'text',
    prefix: '',
    suffix: '',
    fallback: '',
    dateFormat: '',
    hrefTemplate: '',
    className: 'text-sm text-fg',
  },
  render: ({ endpoint, field, renderAs, prefix, suffix, fallback, dateFormat, hrefTemplate, className }) => {
    const contextItem = useDataItem();
    const { getApiEndpoint, tenantUrl } = useSafeWebsiteCtx();
    const routeParams = useSafeHomeRouteParams();
    const [remoteItem, setRemoteItem] = useState<Record<string, any> | null>(null);

    useEffect(() => {
      if (!endpoint) return;
      let alive = true;
      const base = interpolateParams(String(endpoint).replace(/^\/+/, ''), routeParams || {});
      const url = typeof getApiEndpoint === 'function' ? getApiEndpoint(base) : `/api/preview/${base}`;
      fetchTenantPublicApiCached(url)
        .then((payload) => {
          if (!alive) return;
          const record = payload?.data && !Array.isArray(payload.data) ? payload.data : Array.isArray(payload?.data) ? payload.data[0] : payload;
          setRemoteItem(record && typeof record === 'object' ? record : null);
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, [endpoint, getApiEndpoint, routeParams]);

    const source = endpoint ? remoteItem : contextItem;
    const rawVal = getNestedValue(source, field || 'title');
    const formatted = formatFieldVal(rawVal, dateFormat) || fallback || '';

    if (renderAs === 'image') {
      const safe = sanitizeSafeUrl(formatted, '', { allowDataImage: true });
      if (!safe) return null;
      return <img src={safe} alt={String(source?.title || source?.name || '')} className={className || 'w-full h-48 object-cover rounded-lg'} loading="lazy" />;
    }

    if (renderAs === 'pdf') {
      const safe = sanitizeSafeUrl(formatted, '');
      if (!safe || safe === '#') return null;
      return (
        <div className="space-y-2 w-full">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-semibold text-fg flex items-center gap-1.5">
              <FiFileText className="w-4 h-4 text-primary" />
              Attached PDF Document
            </span>
            <a
              href={safe}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-light text-xs font-semibold hover:opacity-90"
            >
              <FiDownload className="w-3.5 h-3.5" /> Download PDF
            </a>
          </div>
          {/^https?:\/\//i.test(safe) && (
            <iframe
              src={safe}
              title="Notice PDF Preview"
              className="w-full h-[460px] rounded-lg border border-border bg-surface"
            />
          )}
        </div>
      );
    }

    if (renderAs === 'link') {
      const href = resolveTenantHref(interpolateItemString(hrefTemplate || formatted || '#', source), tenantUrl);
      return (
        <NextLink href={href} className={className || 'text-xs font-semibold text-primary hover:underline'}>
          {prefix || ''}{formatted || 'View Details'}{suffix || ''}
        </NextLink>
      );
    }

    if (renderAs === 'badge') {
      return (
        <span className={className || 'inline-flex items-center px-2 py-0.5 rounded-full bg-primary-soft text-primary border border-primary-border text-[11px] font-semibold'}>
          {prefix || ''}{formatted}{suffix || ''}
        </span>
      );
    }

    if (renderAs === 'heading') {
      return (
        <h3 className={className || 'text-lg font-semibold text-fg tracking-tight'}>
          {prefix || ''}{formatted}{suffix || ''}
        </h3>
      );
    }

    return (
      <span className={className || 'text-sm text-fg'}>
        {prefix || ''}{formatted}{suffix || ''}
      </span>
    );
  },
};

export const DataField = DynamicField;

/* -------------------------------------------------------------------------- */
/* Chrome Containers (Navbar, NavbarDropdown, Sidebar, Footer)                */
/* -------------------------------------------------------------------------- */

interface NavEntry {
  type?: 'link' | 'dropdown';
  label: string;
  href?: string;
  children?: Array<{ label: string; href: string }>;
}

export const NavbarDropdown: ComponentConfig<any> = {
  label: 'NavbarDropdown',
  fields: {
    label: { type: 'text', label: 'Dropdown Label' },
    items: {
      type: 'array',
      label: 'Dropdown Links',
      getItemSummary: (it: any) => it?.label || 'Link',
      defaultItemProps: { label: 'Sub Link', href: '/' },
      arrayFields: {
        label: { type: 'text', label: 'Label' },
        href: { type: 'text', label: 'URL' },
      },
    },
  },
  defaultProps: {
    label: 'Academics',
    items: [
      { label: 'Overview', href: '/academic' },
      { label: 'Departments', href: '/department-info' },
    ],
  },
  render: ({ label, items = [] }) => {
    const { tenantUrl } = useSafeWebsiteCtx();
    const [open, setOpen] = useState(false);
    return (
      <div
        className="relative"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold hover:bg-surface-muted transition-colors cursor-pointer whitespace-nowrap"
          aria-expanded={open}
        >
          <span>{label}</span>
          <FiChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        {open && (
          <div className="absolute top-full left-0 pt-1.5 z-50 min-w-[200px]">
            <div className="rounded-xl border border-border bg-surface text-fg shadow-xl py-1.5 overflow-hidden">
              {(Array.isArray(items) ? items : []).map((child: any, idx: number) => (
                <NextLink
                  key={`${child.href}-${idx}`}
                  href={resolveTenantHref(child.href || '#', tenantUrl)}
                  onClick={() => setOpen(false)}
                  className="block px-3.5 py-2 text-xs font-medium text-fg hover:bg-surface-hover transition-colors"
                >
                  {child.label}
                </NextLink>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  },
};

export const Navbar: ComponentConfig<any> = {
  label: 'Navbar',
  fields: {
    sticky: {
      type: 'radio',
      label: 'Sticky',
      options: [
        { label: 'Yes', value: 'yes' },
        { label: 'No', value: 'no' },
      ],
    },
    brandName: { type: 'text', label: 'Brand Override (blank = live site name)' },
    announcementText: { type: 'text', label: 'Announcement Bar Text (optional)' },
    links: {
      type: 'array',
      label: 'Navigation Links & Dropdowns',
      getItemSummary: (it: NavEntry) => `${it?.label || 'Item'} (${it?.type || 'link'})`,
      defaultItemProps: { type: 'link', label: 'Link', href: '/', children: [] },
      arrayFields: {
        type: {
          type: 'select',
          label: 'Type',
          options: [
            { label: 'Link', value: 'link' },
            { label: 'Dropdown', value: 'dropdown' },
          ],
        },
        label: { type: 'text', label: 'Label' },
        href: { type: 'text', label: 'URL' },
        children: {
          type: 'array',
          label: 'Dropdown Children',
          getItemSummary: (c: any) => c?.label || 'Child',
          defaultItemProps: { label: 'Sub Link', href: '/' },
          arrayFields: {
            label: { type: 'text', label: 'Label' },
            href: { type: 'text', label: 'URL' },
          },
        },
      },
    },
    className: { type: 'text', label: 'Header CSS Classes' },
    announcementClassName: { type: 'text', label: 'Announcement Bar Classes' },
    ctaLabel: { type: 'text', label: 'Primary CTA Label' },
    ctaHref: { type: 'text', label: 'Primary CTA URL' },
    portalLabel: { type: 'text', label: 'Portal Link Label' },
    portalHref: { type: 'text', label: 'Portal Link URL' },
  },
  defaultProps: {
    sticky: 'yes',
    brandName: '',
    announcementText: '',
    links: [],
    className: 'bg-surface/90 backdrop-blur-md border-b border-border text-fg',
    announcementClassName: 'bg-primary text-light text-[11px] py-1.5 px-4 text-center font-medium',
    ctaLabel: 'Pay Fees',
    ctaHref: '/pay',
    portalLabel: 'Portal Login',
    portalHref: '/auth/access',
  },
  render: ({ sticky, brandName, announcementText, links = [], className, announcementClassName, ctaLabel, ctaHref, portalLabel, portalHref }) => {
    const { website, websiteSettings, tenantUrl, isDark, toggleTheme, setSidebar } = useSafeWebsiteCtx();
    const { activeTheme } = useTenantTheme();
    const [openIdx, setOpenIdx] = useState<number | null>(null);
    const siteName = brandName || website?.name || websiteSettings?.school_name || SCHOOL_NAME;
    const rawLogo = website?.logo || activeTheme?.cover_image || '';
    const safeLogo = sanitizeSafeUrl(rawLogo, '', { allowDataImage: true });

    return (
      <header className={`${sticky === 'no' ? 'relative' : 'sticky top-0'} z-40 w-full ${className || 'bg-surface border-b border-border text-fg'}`}>
        {announcementText ? (
          <div className={announcementClassName || 'bg-primary text-light text-[11px] py-1.5 px-4 text-center'}>
            {announcementText}
          </div>
        ) : null}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <NextLink href={resolveTenantHref('/', tenantUrl)} className="flex items-center gap-2.5 min-w-0 shrink">
            {safeLogo && (
              <img src={safeLogo} alt={siteName} className="w-8 h-8 rounded-lg object-contain shrink-0" />
            )}
            <span className="text-sm sm:text-base font-bold tracking-tight truncate">{siteName}</span>
          </NextLink>

          <nav className="hidden lg:flex items-center gap-1">
            {(Array.isArray(links) ? links : []).map((entry: NavEntry, idx: number) => {
              if (entry.type === 'dropdown' && Array.isArray(entry.children) && entry.children.length > 0) {
                const isOpen = openIdx === idx;
                return (
                  <div
                    key={`${entry.label}-${idx}`}
                    className="relative"
                    onMouseEnter={() => setOpenIdx(idx)}
                    onMouseLeave={() => setOpenIdx(null)}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIdx(isOpen ? null : idx)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold hover:bg-surface-muted transition-colors cursor-pointer whitespace-nowrap"
                      aria-expanded={isOpen}
                    >
                      <span>{entry.label}</span>
                      <FiChevronDown className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="absolute top-full left-0 pt-1.5 z-50 min-w-[210px]">
                        <div className="rounded-xl border border-border bg-surface text-fg shadow-xl py-1.5 overflow-hidden">
                          {entry.children.map((ch, cIdx) => (
                            <NextLink
                              key={`${ch.href}-${cIdx}`}
                              href={resolveTenantHref(ch.href || '#', tenantUrl)}
                              onClick={() => setOpenIdx(null)}
                              className="block px-3.5 py-2 text-xs font-medium text-fg hover:bg-surface-hover transition-colors"
                            >
                              {ch.label}
                            </NextLink>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              }
              return (
                <NextLink
                  key={`${entry.label}-${idx}`}
                  href={resolveTenantHref(entry.href || '#', tenantUrl)}
                  className="px-2.5 py-1.5 rounded-md text-xs font-semibold hover:bg-surface-muted transition-colors whitespace-nowrap"
                >
                  {entry.label}
                </NextLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {typeof toggleTheme === 'function' && (
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-lg border border-border bg-surface/60 hover:bg-surface-muted transition-colors cursor-pointer"
                aria-label="Toggle color mode"
              >
                {isDark ? <FiSun className="w-3.5 h-3.5" /> : <FiMoon className="w-3.5 h-3.5" />}
              </button>
            )}
            {portalLabel && (
              <NextLink
                href={resolveTenantHref(portalHref || '/auth/access', tenantUrl)}
                className="hidden sm:inline-flex px-3 py-1.5 rounded-lg border border-border text-xs font-semibold hover:bg-surface-muted transition-colors whitespace-nowrap"
              >
                {portalLabel}
              </NextLink>
            )}
            {ctaLabel && (
              <NextLink
                href={resolveTenantHref(ctaHref || '/pay', tenantUrl)}
                className="hidden md:inline-flex px-3 py-1.5 rounded-lg bg-primary text-light text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                {ctaLabel}
              </NextLink>
            )}
            <button
              type="button"
              onClick={() => typeof setSidebar === 'function' && setSidebar(true)}
              className="lg:hidden p-2 rounded-lg border border-border hover:bg-surface-muted transition-colors cursor-pointer"
              aria-label="Open menu"
            >
              <FiMenu className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>
    );
  },
};

export const Sidebar: ComponentConfig<any> = {
  label: 'Sidebar',
  fields: {
    position: {
      type: 'radio',
      label: 'Drawer Side',
      options: [
        { label: 'Left', value: 'left' },
        { label: 'Right', value: 'right' },
      ],
    },
    links: {
      type: 'array',
      label: 'Navigation Links',
      getItemSummary: (it: any) => `${it?.group ? `[${it.group}] ` : ''}${it?.label || 'Link'}`,
      defaultItemProps: { group: 'Menu', label: 'Link', href: '/' },
      arrayFields: {
        group: { type: 'text', label: 'Group' },
        label: { type: 'text', label: 'Label' },
        href: { type: 'text', label: 'URL' },
      },
    },
    className: { type: 'text', label: 'Drawer CSS Classes' },
  },
  defaultProps: {
    position: 'right',
    links: [],
    className: 'bg-surface text-fg',
  },
  render: ({ links = [], className, onCloseDrawer }) => {
    const { website, websiteSettings, tenantUrl } = useSafeWebsiteCtx();
    const siteName = website?.name || websiteSettings?.school_name || SCHOOL_NAME;
    const grouped = useMemo(() => {
      const map = new Map<string, Array<{ label: string; href: string }>>();
      for (const item of Array.isArray(links) ? links : []) {
        const grp = item?.group || 'Navigation';
        if (!map.has(grp)) map.set(grp, []);
        map.get(grp)!.push({ label: item?.label || 'Link', href: item?.href || '#' });
      }
      return Array.from(map.entries());
    }, [links]);

    return (
      <div className={`w-full h-full flex flex-col ${className || 'bg-surface text-fg'}`}>
        <div className="px-4 py-3.5 border-b border-border flex items-center justify-between gap-2 shrink-0">
          <span className="text-sm font-bold truncate">{siteName}</span>
          {typeof onCloseDrawer === 'function' && (
            <button
              type="button"
              onClick={onCloseDrawer}
              className="p-1.5 rounded-lg border border-border hover:bg-surface-hover cursor-pointer"
              aria-label="Close drawer"
            >
              <FiX className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          {grouped.map(([grp, items]) => (
            <div key={grp} className="space-y-1">
              <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-fg-subtle">{grp}</div>
              {items.map((it, idx) => (
                <NextLink
                  key={`${it.href}-${idx}`}
                  href={resolveTenantHref(it.href, tenantUrl)}
                  onClick={() => typeof onCloseDrawer === 'function' && onCloseDrawer()}
                  className="block px-3 py-2 rounded-lg text-xs font-medium text-fg hover:bg-surface-hover transition-colors"
                >
                  {it.label}
                </NextLink>
              ))}
            </div>
          ))}
        </div>
        <div className="p-3 border-t border-border grid grid-cols-2 gap-2 shrink-0">
          <NextLink
            href={resolveTenantHref('/pay', tenantUrl)}
            className="text-center py-2 rounded-lg border border-border text-xs font-semibold hover:bg-surface-hover"
          >
            Pay Fees
          </NextLink>
          <NextLink
            href={resolveTenantHref('/auth/access', tenantUrl)}
            className="text-center py-2 rounded-lg bg-primary text-light text-xs font-semibold hover:opacity-90"
          >
            Portal
          </NextLink>
        </div>
      </div>
    );
  },
};

export const Footer: ComponentConfig<any> = {
  label: 'Footer',
  fields: {
    tagline: { type: 'textarea', label: 'Tagline' },
    columns: {
      type: 'array',
      label: 'Link Columns',
      getItemSummary: (col: any) => col?.heading || 'Column',
      defaultItemProps: { heading: 'Links', linksText: 'Home|/' },
      arrayFields: {
        heading: { type: 'text', label: 'Heading' },
        linksText: { type: 'textarea', label: 'Links (one per line: Label|/path)' },
      },
    },
    className: { type: 'text', label: 'Footer CSS Classes' },
    copyrightSuffix: { type: 'text', label: 'Copyright Suffix' },
  },
  defaultProps: {
    tagline: 'Official digital campus portal powered by transparent academic operations.',
    columns: [],
    className: 'bg-surface border-t border-border text-fg',
    copyrightSuffix: 'All rights reserved.',
  },
  render: ({ tagline, columns = [], className, copyrightSuffix }) => {
    const { website, websiteSettings, tenantUrl } = useSafeWebsiteCtx();
    const siteName = website?.name || websiteSettings?.school_name || SCHOOL_NAME;
    const email = website?.contact_email || websiteSettings?.contact_email || '';
    const phone = website?.contact_phone || websiteSettings?.contact_phone || '';
    const address = website?.address || websiteSettings?.address || '';

    return (
      <footer className={`w-full ${className || 'bg-surface border-t border-border text-fg'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
            <div className="lg:col-span-2 space-y-3">
              <div className="text-lg font-bold tracking-tight">{siteName}</div>
              {tagline && <p className="text-xs opacity-80 leading-relaxed max-w-sm">{tagline}</p>}
              <div className="space-y-1 text-xs opacity-80">
                {address && <div className="flex items-start gap-2"><FiMapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" /><span>{address}</span></div>}
                {phone && <div className="flex items-center gap-2"><FiPhone className="w-3.5 h-3.5 shrink-0" /><span>{phone}</span></div>}
                {email && <div className="flex items-center gap-2"><FiMail className="w-3.5 h-3.5 shrink-0" /><span>{email}</span></div>}
              </div>
            </div>

            {(Array.isArray(columns) ? columns : []).map((col: any, idx: number) => {
              const rows = String(col?.linksText || '')
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean)
                .map((line) => {
                  const [lbl, href = '#'] = line.split('|');
                  return { label: lbl.trim(), href: href.trim() };
                });
              return (
                <div key={`${col?.heading}-${idx}`} className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider opacity-90">{col?.heading}</h4>
                  <ul className="space-y-1.5 text-xs">
                    {rows.map((r, rIdx) => (
                      <li key={`${r.href}-${rIdx}`}>
                        <NextLink
                          href={resolveTenantHref(r.href, tenantUrl)}
                          className="opacity-75 hover:opacity-100 hover:underline transition-opacity"
                        >
                          {r.label}
                        </NextLink>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          <div className="pt-6 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs opacity-75">
            <span>© {new Date().getFullYear()} {siteName}. {copyrightSuffix || 'All rights reserved.'}</span>
            <div className="flex flex-wrap items-center gap-4">
              <NextLink href={resolveTenantHref('/policies', tenantUrl)} className="hover:underline">Policies</NextLink>
              <NextLink href={resolveTenantHref('/faqs', tenantUrl)} className="hover:underline">FAQs</NextLink>
              <NextLink href={resolveTenantHref('/contact', tenantUrl)} className="hover:underline">Contact</NextLink>
            </div>
          </div>
        </div>
      </footer>
    );
  },
};

export const ATOMIC_COMPONENTS: Record<string, ComponentConfig<any>> = {
  Container,
  Section,
  FlexBox,
  GridBox,
  Divider,
  Spacer,
  Text,
  Heading,
  Button,
  Link,
  Image,
  Badge,
  Icon,
  DynamicList,
  DataList,
  DataLoop,
  DynamicField,
  DataField,
  Navbar,
  NavbarDropdown,
  Sidebar,
  Footer,
  ...CARD_DOCUMENT_PRIMITIVES,
};
