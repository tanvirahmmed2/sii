'use client';
import React, { useContext, useEffect, useMemo, useState } from 'react';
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
import { useCraftMeta, useCraftNodeBridge } from 'src/lib/craft/craftAdapter';
import {
  BoundFormatter,
  CraftDataContext,
  formatBoundValue,
  getSafePath,
  isAllowedPublicEndpoint,
  resolveBindingExpression,
  sanitizeBoundUrl,
  useCraftDataScope,
} from 'src/lib/craft/dataContext';
import { sanitizeSafeUrl } from 'src/lib/themes/validation';
import { TenantWebsiteContext } from 'src/component/helper/WebsiteContext';
import { useTenantTheme } from 'src/component/themes/TenantThemeContext';
import { useSafeHomeRouteParams } from 'src/component/themes/TenantRouteParamsContext';
import { fetchTenantPublicApiCached } from 'src/lib/themes/liveApiFetchCache';
import { SCHOOL_NAME } from 'src/lib/database/secret';
import { CARD_DOCUMENT_PRIMITIVES } from './CardDocumentPrimitives';

/* -------------------------------------------------------------------------- */
/* Data Binding Helpers & Shared Components                                   */
/* -------------------------------------------------------------------------- */

export function useDataItem() {
  return useCraftDataScope().item;
}

function interpolateParams(raw: string, params: Record<string, string>): string {
  return String(raw || '').replace(/\{\{\s*params\.([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key) =>
    encodeURIComponent(String(params?.[key] ?? ''))
  );
}

function buildQueryFromEndpointAndFilters(
  rawEndpoint: string,
  rawFilters: string | undefined,
  routeParams: Record<string, string>,
  extra?: { limit?: number | string; sort?: string }
): string {
  const base = interpolateParams(String(rawEndpoint || '').replace(/^\/+/, ''), routeParams || {});
  const [pathPart, existingQs = ''] = base.split('?');
  const qs = new URLSearchParams(existingQs);

  if (rawFilters && String(rawFilters).trim()) {
    const interpolatedFilters = interpolateParams(String(rawFilters).trim().replace(/^[?&]+/, ''), routeParams || {});
    const fParams = new URLSearchParams(interpolatedFilters);
    fParams.forEach((val, key) => {
      if (key && val !== '') qs.set(key, val);
    });
  }
  if (extra?.limit && !qs.has('limit')) qs.set('limit', String(extra.limit));
  if (extra?.sort && !qs.has('sort')) qs.set('sort', String(extra.sort));

  const qsStr = qs.toString();
  return qsStr ? `${pathPart}?${qsStr}` : pathPart;
}

function useSafeWebsiteCtx() {
  return useContext<any>(TenantWebsiteContext) || {};
}

function resolveTenantHref(rawHref: string, tenantUrl?: (p: string) => string): string {
  const safe = sanitizeSafeUrl(rawHref, '#');
  if (
    !safe ||
    safe === '#' ||
    safe.startsWith('http://') ||
    safe.startsWith('https://') ||
    safe.startsWith('mailto:') ||
    safe.startsWith('tel:')
  ) {
    return safe || '#';
  }
  return typeof tenantUrl === 'function' ? tenantUrl(safe) : safe;
}

function extractListFromPayload(payload: any): any[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.items)) return payload.items;
  for (const key of [
    'notices',
    'events',
    'news',
    'courses',
    'teachers',
    'awards',
    'clubs',
    'departments',
    'classes',
    'officers',
    'board_members',
    'alumni',
    'faqs',
    'policies',
    'facilities',
    'hostels',
    'gallery',
    'abouts',
    'histories',
    'missions',
    'visions',
    'milestones',
    'collaborations',
    'expenses',
    'heads',
  ]) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

function extractPrimaryRecord(payload: any): Record<string, any> | null {
  if (!payload || typeof payload !== 'object') return null;
  if (payload.data && !Array.isArray(payload.data) && typeof payload.data === 'object') return payload.data;
  if (Array.isArray(payload.data) && payload.data[0] && typeof payload.data[0] === 'object') return payload.data[0];
  if (payload.activeWindow && typeof payload.activeWindow === 'object') return payload.activeWindow;
  return payload;
}

function resolveBoundText(opts: {
  rawText: string;
  bindField?: string;
  bindFallback?: string;
  bindFormatter?: BoundFormatter | string;
  scope: { item: Record<string, any> | null; data: Record<string, any> | null };
  routeParams: Record<string, string>;
  isEditing: boolean;
}): { value: string; isEmptyRaw: boolean } {
  const { rawText, bindField, bindFallback, bindFormatter, scope, routeParams, isEditing } = opts;

  if (bindField && String(bindField).trim()) {
    const key = String(bindField).trim();
    const cleanedKey = key.replace(/^item\./, '').replace(/^data\./, '').replace(/^params\./, '');
    let found: any = undefined;
    if (key.startsWith('data.')) found = getSafePath(scope.data, cleanedKey);
    else if (key.startsWith('params.')) found = getSafePath(routeParams, cleanedKey);
    else if (key.startsWith('item.')) found = getSafePath(scope.item, cleanedKey);
    else {
      found = getSafePath(scope.item, cleanedKey);
      if (found === undefined) found = getSafePath(scope.data, cleanedKey);
      if (found === undefined) found = getSafePath(routeParams, cleanedKey);
    }
    const formatted = formatBoundValue(found, bindFormatter);
    if (formatted !== '') return { value: formatted, isEmptyRaw: false };
    const fb = bindFallback || (isEditing ? `{{ ${key} }}` : rawText || '');
    return { value: fb, isEmptyRaw: true };
  }

  const str = String(rawText ?? '');
  if (str.includes('{{')) {
    const resolved = resolveBindingExpression(str, { item: scope.item, data: scope.data, params: routeParams });
    const formatted = bindFormatter ? formatBoundValue(resolved, bindFormatter) : resolved;
    const isEmpty = formatted.trim() === '';
    if (!isEmpty) return { value: formatted, isEmptyRaw: false };
    const fb = bindFallback || (isEditing ? str : '');
    return { value: fb, isEmptyRaw: true };
  }

  return { value: str, isEmptyRaw: str.trim() === '' };
}

/**
 * Optional container-level data binding provider (used on `Section` and `Container`)
 * so any nested element can inject `{{ data.<key> }}` or `{{ item.<key> }}`.
 */
const ContainerDataScope: React.FC<{
  endpoint?: string;
  filters?: string;
  children: React.ReactNode;
}> = ({ endpoint, filters, children }) => {
  const { getApiEndpoint } = useSafeWebsiteCtx();
  const routeParams = useSafeHomeRouteParams() || {};
  const parentScope = useCraftDataScope();
  const [payloadData, setPayloadData] = useState<Record<string, any> | null>(null);

  const cleanEp = String(endpoint || '').trim();
  const allowed = cleanEp ? isAllowedPublicEndpoint(cleanEp) : false;

  const resolvedUrl = useMemo(() => {
    if (!cleanEp || !allowed) return '';
    const fullPath = buildQueryFromEndpointAndFilters(cleanEp, filters, routeParams);
    return typeof getApiEndpoint === 'function' ? getApiEndpoint(fullPath) : `/api/preview/${fullPath}`;
  }, [cleanEp, allowed, filters, routeParams, getApiEndpoint]);

  useEffect(() => {
    if (!resolvedUrl) {
      setPayloadData(null);
      return;
    }
    let alive = true;
    fetchTenantPublicApiCached(resolvedUrl)
      .then((payload) => {
        if (!alive) return;
        setPayloadData(extractPrimaryRecord(payload));
      })
      .catch(() => {
        if (!alive) return;
        setPayloadData(null);
      });
    return () => {
      alive = false;
    };
  }, [resolvedUrl]);

  if (!cleanEp) return <>{children}</>;

  return (
    <CraftDataContext.Provider
      value={{
        item: parentScope.item,
        data: payloadData ?? parentScope.data,
        endpoint: allowed ? cleanEp : parentScope.endpoint,
      }}
    >
      {children}
    </CraftDataContext.Provider>
  );
};

/**
 * Direct inline canvas text editor triggered on double-click in edit mode.
 * Writes serializable string values straight into Craft.js node props.
 */
const InlineEditableText: React.FC<{
  nodeId: string;
  propKey: string;
  rawValue: string;
  displayValue: string;
  tag: 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div';
  multiline?: boolean;
  locked?: boolean;
  className?: string;
}> = ({ nodeId, propKey, rawValue, displayValue, tag, multiline = false, locked = false, className }) => {
  const { isEditing } = useCraftMeta();
  const { updateNodeProp } = useCraftNodeBridge();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(rawValue);

  useEffect(() => {
    if (!editing) setDraft(rawValue);
  }, [rawValue, editing]);

  const commit = (val: string) => {
    setEditing(false);
    if (val !== rawValue) {
      updateNodeProp(nodeId, propKey, val);
    }
  };

  if (isEditing && editing && !locked) {
    const commonProps = {
      autoFocus: true,
      value: draft,
      onClick: (e: React.MouseEvent) => e.stopPropagation(),
      onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setDraft(e.target.value);
        updateNodeProp(nodeId, propKey, e.target.value);
      },
      onBlur: () => commit(draft),
      onKeyDown: (e: React.KeyboardEvent) => {
        e.stopPropagation();
        if (e.key === 'Escape') {
          setDraft(rawValue);
          updateNodeProp(nodeId, propKey, rawValue);
          setEditing(false);
        } else if (e.key === 'Enter' && !multiline) {
          e.preventDefault();
          commit(draft);
        }
      },
      className: `${className || ''} bg-surface/95 text-fg border border-primary rounded px-1.5 py-0.5 outline-none min-w-[4ch] w-full`.trim(),
    };
    return multiline ? <textarea {...commonProps} rows={Math.max(2, draft.split('\n').length)} /> : <input type="text" {...commonProps} />;
  }

  const Tag = tag as any;
  return (
    <Tag
      className={`${className || ''} ${isEditing && !locked ? 'cursor-text' : ''}`.trim()}
      onDoubleClick={
        isEditing && !locked
          ? (e: React.MouseEvent) => {
              e.stopPropagation();
              e.preventDefault();
              setDraft(rawValue);
              setEditing(true);
            }
          : undefined
      }
      title={isEditing && !locked ? 'Double-click to edit text inline' : undefined}
    >
      {displayValue}
    </Tag>
  );
};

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
    dataEndpoint: '',
    dataFilters: '',
    content: [],
  },
  render: ({ maxWidth, paddingClass, className, dataEndpoint, dataFilters, content: Content }) => (
    <ContainerDataScope endpoint={dataEndpoint} filters={dataFilters}>
      <div className={`${maxWidth || 'max-w-7xl mx-auto w-full'} ${paddingClass || ''} ${className || ''}`.trim()}>
        {typeof Content === 'function' ? <Content /> : null}
      </div>
    </ContainerDataScope>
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
    dataEndpoint: '',
    dataFilters: '',
    content: [],
  },
  render: ({ anchorId, paddingClass, bgClass, borderClass, className, dataEndpoint, dataFilters, content: Content }) => (
    <ContainerDataScope endpoint={dataEndpoint} filters={dataFilters}>
      <section
        id={anchorId || undefined}
        className={`w-full min-w-0 ${paddingClass || ''} ${bgClass || ''} ${borderClass || ''} ${className || ''}`.trim()}
      >
        {typeof Content === 'function' ? <Content /> : null}
      </section>
    </ContainerDataScope>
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
  /**
   * Passes flex classes DIRECTLY to `<Content />` (`<div data-craft-slot="content">`)
   * so child buttons/items sit directly inside the flex container without a block wrapper.
   */
  render: ({ direction, justify, align, wrap, gapClass, className, content: Content }) => {
    const slotCls = `flex w-full min-w-0 ${direction || 'flex-row'} ${justify || ''} ${align || ''} ${wrap || ''} ${gapClass || ''} ${className || ''}`.trim();
    return typeof Content === 'function' ? <Content className={slotCls} /> : <div className={slotCls} />;
  },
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
  /**
   * Passes grid classes DIRECTLY to `<Content />` (`<div data-craft-slot="content">`)
   * so grid children become direct CSS grid items.
   */
  render: ({ columns, gapClass, className, content: Content }) => {
    const slotCls = `grid w-full min-w-0 ${columns || 'grid-cols-1 md:grid-cols-2'} ${gapClass || 'gap-5'} ${className || ''}`.trim();
    return typeof Content === 'function' ? <Content className={slotCls} /> : <div className={slotCls} />;
  },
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
  render: ({ id, text, level, className, bindField, bindFallback, bindFormatter, hideIfEmpty, locked, craft }) => {
    const scope = useCraftDataScope();
    const routeParams = useSafeHomeRouteParams() || {};
    const isEditing = Boolean(craft?.isEditing);
    const { value: resolved, isEmptyRaw } = resolveBoundText({
      rawText: String(text || ''),
      bindField,
      bindFallback,
      bindFormatter,
      scope,
      routeParams,
      isEditing,
    });
    if ((hideIfEmpty === 'yes' || hideIfEmpty === true) && isEmptyRaw && !isEditing) return null;
    const tag = (['h1', 'h2', 'h3', 'h4'].includes(level) ? level : 'h2') as 'h1' | 'h2' | 'h3' | 'h4';
    return (
      <InlineEditableText
        nodeId={id}
        propKey="text"
        rawValue={String(text || '')}
        displayValue={resolved}
        tag={tag}
        locked={Boolean(locked)}
        className={className || 'text-2xl font-bold text-fg'}
      />
    );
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
  render: ({ id, text, as, className, bindField, bindFallback, bindFormatter, hideIfEmpty, locked, craft }) => {
    const scope = useCraftDataScope();
    const routeParams = useSafeHomeRouteParams() || {};
    const isEditing = Boolean(craft?.isEditing);
    const { value: resolved, isEmptyRaw } = resolveBoundText({
      rawText: String(text || ''),
      bindField,
      bindFallback,
      bindFormatter,
      scope,
      routeParams,
      isEditing,
    });
    if ((hideIfEmpty === 'yes' || hideIfEmpty === true) && isEmptyRaw && !isEditing) return null;
    const tag = (as === 'span' || as === 'div' ? as : 'p') as 'p' | 'span' | 'div';
    return (
      <InlineEditableText
        nodeId={id}
        propKey="text"
        rawValue={String(text || '')}
        displayValue={resolved}
        tag={tag}
        multiline
        locked={Boolean(locked)}
        className={className || 'text-sm text-fg-muted leading-relaxed'}
      />
    );
  },
};

export const Button: ComponentConfig<any> = {
  label: 'Button',
  inline: true,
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
  render: ({ id, label, href, variant, size, className, bindField, bindFallback, bindFormatter, hideIfEmpty, locked, craft }) => {
    const { tenantUrl } = useSafeWebsiteCtx();
    const scope = useCraftDataScope();
    const routeParams = useSafeHomeRouteParams() || {};
    const isEditing = Boolean(craft?.isEditing);
    const { value: resolvedLabel, isEmptyRaw } = resolveBoundText({
      rawText: String(label || ''),
      bindField,
      bindFallback,
      bindFormatter,
      scope,
      routeParams,
      isEditing,
    });
    if ((hideIfEmpty === 'yes' || hideIfEmpty === true) && isEmptyRaw && !isEditing) return null;
    const safeInterpolated = sanitizeBoundUrl(String(href || '#'), {
      item: scope.item,
      data: scope.data,
      params: routeParams,
    });
    const resolvedHref = resolveTenantHref(safeInterpolated, tenantUrl);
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
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-all whitespace-nowrap shrink-0 ${variantCls} ${sizeCls} ${className || ''}`.trim()}
      >
        <InlineEditableText
          nodeId={id}
          propKey="label"
          rawValue={String(label || '')}
          displayValue={resolvedLabel}
          tag="span"
          locked={Boolean(locked)}
          className="inline"
        />
      </NextLink>
    );
  },
};

export const Link: ComponentConfig<any> = {
  label: 'Link',
  inline: true,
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
  render: ({ id, label, href, openInNewTab, className, content: Content, bindField, bindFallback, bindFormatter, hideIfEmpty, locked, craft }) => {
    const { tenantUrl } = useSafeWebsiteCtx();
    const scope = useCraftDataScope();
    const routeParams = useSafeHomeRouteParams() || {};
    const isEditing = Boolean(craft?.isEditing);
    const { value: resolvedLabel, isEmptyRaw } = resolveBoundText({
      rawText: String(label || ''),
      bindField,
      bindFallback,
      bindFormatter,
      scope,
      routeParams,
      isEditing,
    });
    if ((hideIfEmpty === 'yes' || hideIfEmpty === true) && isEmptyRaw && !isEditing && String(label || '') !== '') return null;
    const safeInterpolated = sanitizeBoundUrl(String(href || '#'), {
      item: scope.item,
      data: scope.data,
      params: routeParams,
    });
    const resolvedHref = resolveTenantHref(safeInterpolated, tenantUrl);
    return (
      <NextLink
        href={resolvedHref}
        target={openInNewTab === 'yes' ? '_blank' : undefined}
        rel={openInNewTab === 'yes' ? 'noopener noreferrer' : undefined}
        className={className || 'text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1 shrink-0'}
      >
        {typeof Content === 'function' && String(label || '') === '' ? (
          <Content />
        ) : (
          <InlineEditableText
            nodeId={id}
            propKey="label"
            rawValue={String(label || '')}
            displayValue={resolvedLabel}
            tag="span"
            locked={Boolean(locked)}
            className="inline"
          />
        )}
      </NextLink>
    );
  },
};

export const Image: ComponentConfig<any> = {
  label: 'Image',
  fields: {
    src: { type: 'text', label: 'Image URL (or {{ item.image }})' },
    alt: { type: 'text', label: 'Alt Text' },
    href: { type: 'text', label: 'Optional Link URL (e.g. /news/{{ item.slug }})' },
    className: { type: 'text', label: 'CSS Classes' },
  },
  defaultProps: {
    src: '',
    alt: 'Campus media',
    href: '',
    className: 'w-full h-56 object-cover rounded-xl border border-border bg-bg-subtle',
  },
  render: ({ src, alt, href, className, bindField, bindFallback, hideIfEmpty, craft }) => {
    const scope = useCraftDataScope();
    const { tenantUrl } = useSafeWebsiteCtx();
    const routeParams = useSafeHomeRouteParams() || {};
    const isEditing = Boolean(craft?.isEditing);
    const { value: resolvedSrc, isEmptyRaw } = resolveBoundText({
      rawText: String(src || ''),
      bindField,
      bindFallback,
      scope,
      routeParams,
      isEditing,
    });
    const safe = sanitizeSafeUrl(resolvedSrc, '', { allowDataImage: true });
    if ((hideIfEmpty === 'yes' || hideIfEmpty === true) && (isEmptyRaw || !safe) && !isEditing) return null;
    const resolvedAlt = resolveBindingExpression(String(alt || ''), {
      item: scope.item,
      data: scope.data,
      params: routeParams,
    });
    const imgNode = !safe ? (
      <div
        className={`${className || 'w-full h-48 rounded-xl border border-border'} flex items-center justify-center bg-surface-muted text-fg-subtle text-xs`}
      >
        {resolvedAlt || 'Image'}
      </div>
    ) : (
      <img
        src={safe}
        alt={resolvedAlt}
        className={className || 'w-full h-auto rounded-xl object-cover'}
        loading="lazy"
      />
    );
    if (href && String(href).trim()) {
      const targetUrl = resolveTenantHref(
        sanitizeBoundUrl(String(href), { item: scope.item, data: scope.data, params: routeParams }),
        tenantUrl
      );
      return <NextLink href={targetUrl} className="block">{imgNode}</NextLink>;
    }
    return imgNode;
  },
};

export const Badge: ComponentConfig<any> = {
  label: 'Badge',
  inline: true,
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
  render: ({ id, label, variant, className, bindField, bindFallback, bindFormatter, hideIfEmpty, locked, craft }) => {
    const scope = useCraftDataScope();
    const routeParams = useSafeHomeRouteParams() || {};
    const isEditing = Boolean(craft?.isEditing);
    const { value: resolved, isEmptyRaw } = resolveBoundText({
      rawText: String(label || ''),
      bindField,
      bindFallback,
      bindFormatter,
      scope,
      routeParams,
      isEditing,
    });
    if ((hideIfEmpty === 'yes' || hideIfEmpty === true) && isEmptyRaw && !isEditing) return null;
    const cls =
      variant === 'secondary'
        ? 'bg-secondary-soft text-secondary border-secondary-border'
        : variant === 'neutral'
          ? 'bg-surface-muted text-fg-muted border-border'
          : 'bg-primary-soft text-primary border-primary-border';
    return (
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold tracking-wide shrink-0 ${cls} ${className || ''}`.trim()}
      >
        <InlineEditableText
          nodeId={id}
          propKey="label"
          rawValue={String(label || '')}
          displayValue={resolved}
          tag="span"
          locked={Boolean(locked)}
          className="inline"
        />
      </span>
    );
  },
};

export const Icon: ComponentConfig<any> = {
  label: 'Icon',
  inline: true,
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
    dataFilters: { type: 'text', label: 'Query Filters (e.g. category=academic&limit=6)' },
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
    dataFilters: '',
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
    dataFilters,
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
    const routeParams = useSafeHomeRouteParams() || {};
    const [items, setItems] = useState<any[]>([]);
    const [rawPayload, setRawPayload] = useState<Record<string, any> | null>(null);
    const [loading, setLoading] = useState(true);
    const [queryText, setQueryText] = useState('');

    const cleanEp = String(endpoint || 'home/notices').trim();
    const allowed = isAllowedPublicEndpoint(cleanEp);

    const resolvedEndpoint = useMemo(() => {
      if (!allowed) return '';
      const fullPath = buildQueryFromEndpointAndFilters(cleanEp, dataFilters, routeParams, { limit, sort });
      return typeof getApiEndpoint === 'function' ? getApiEndpoint(fullPath) : `/api/preview/${fullPath}`;
    }, [cleanEp, allowed, dataFilters, limit, sort, getApiEndpoint, routeParams]);

    useEffect(() => {
      if (!resolvedEndpoint) {
        setItems([]);
        setLoading(false);
        return;
      }
      let alive = true;
      setLoading(true);
      fetchTenantPublicApiCached(resolvedEndpoint)
        .then((payload) => {
          if (!alive) return;
          setRawPayload(extractPrimaryRecord(payload));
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

    if (!allowed) {
      return (
        <div className="rounded-xl border border-secondary-border bg-secondary-soft p-4 text-xs text-secondary">
          Endpoint &ldquo;{cleanEp}&rdquo; is not in the allowlisted public API catalog.
        </div>
      );
    }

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
              <CraftDataContext.Provider
                key={record?.id ?? idx}
                value={{ item: record, data: rawPayload, endpoint: cleanEp }}
              >
                <div className={itemClassName || 'rounded-xl border border-border bg-surface p-5 min-w-0'}>
                  {typeof ItemTemplate === 'function' ? <ItemTemplate /> : null}
                </div>
              </CraftDataContext.Provider>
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
      label: 'Format',
      options: [
        { label: 'None', value: '' },
        { label: 'Readable Date (Dec 27, 2026)', value: 'date' },
        { label: 'ISO Date (2026-12-27)', value: 'date-iso' },
        { label: 'Currency (৳)', value: 'currency' },
        { label: 'Truncate (120 chars)', value: 'truncate' },
        { label: 'UPPERCASE', value: 'upper' },
        { label: 'lowercase', value: 'lower' },
      ],
    },
    hrefTemplate: { type: 'text', label: 'Link URL Template (e.g. /notices/{{ item.slug }})' },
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
  render: ({
    endpoint,
    field,
    renderAs,
    prefix,
    suffix,
    fallback,
    dateFormat,
    bindFormatter,
    bindField,
    bindFallback,
    hideIfEmpty,
    hrefTemplate,
    href,
    className,
    craft,
  }) => {
    const scope = useCraftDataScope();
    const { getApiEndpoint, tenantUrl } = useSafeWebsiteCtx();
    const routeParams = useSafeHomeRouteParams() || {};
    const isEditing = Boolean(craft?.isEditing);
    const [remoteItem, setRemoteItem] = useState<Record<string, any> | null>(null);

    const cleanEp = String(endpoint || '').trim();
    const allowed = cleanEp ? isAllowedPublicEndpoint(cleanEp) : true;

    useEffect(() => {
      if (!cleanEp || !allowed) {
        setRemoteItem(null);
        return;
      }
      let alive = true;
      const fullPath = buildQueryFromEndpointAndFilters(cleanEp, undefined, routeParams);
      const url = typeof getApiEndpoint === 'function' ? getApiEndpoint(fullPath) : `/api/preview/${fullPath}`;
      fetchTenantPublicApiCached(url)
        .then((payload) => {
          if (!alive) return;
          setRemoteItem(extractPrimaryRecord(payload));
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, [cleanEp, allowed, getApiEndpoint, routeParams]);

    const activeKey = String(bindField || field || 'title').trim();
    const effectiveFormatter = (bindFormatter || (dateFormat === 'short' ? 'date' : dateFormat === 'iso' ? 'date-iso' : dateFormat) || '') as BoundFormatter;
    const sourceScope = cleanEp ? { item: remoteItem, data: remoteItem } : scope;
    const cleanedKey = activeKey.replace(/^item\./, '').replace(/^data\./, '');
    const rawVal = getSafePath(sourceScope.item, cleanedKey) ?? getSafePath(sourceScope.data, cleanedKey);
    const formatted = formatBoundValue(rawVal, effectiveFormatter) || bindFallback || fallback || '';

    if ((hideIfEmpty === 'yes' || hideIfEmpty === true) && !rawVal && !isEditing) return null;

    if (renderAs === 'image') {
      const safe = sanitizeSafeUrl(formatted, '', { allowDataImage: true });
      if (!safe) return null;
      return (
        <img
          src={safe}
          alt={String(sourceScope.item?.title || sourceScope.item?.name || sourceScope.data?.title || '')}
          className={className || 'w-full h-48 object-cover rounded-lg'}
          loading="lazy"
        />
      );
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
      const targetHref = resolveTenantHref(
        sanitizeBoundUrl(String(href || hrefTemplate || formatted || '#'), {
          item: sourceScope.item,
          data: sourceScope.data,
          params: routeParams,
        }),
        tenantUrl
      );
      return (
        <NextLink href={targetHref} className={className || 'text-xs font-semibold text-primary hover:underline'}>
          {prefix || ''}
          {formatted || 'View Details'}
          {suffix || ''}
        </NextLink>
      );
    }

    if (renderAs === 'badge') {
      return (
        <span
          className={
            className ||
            'inline-flex items-center px-2 py-0.5 rounded-full bg-primary-soft text-primary border border-primary-border text-[11px] font-semibold'
          }
        >
          {prefix || ''}
          {formatted}
          {suffix || ''}
        </span>
      );
    }

    if (renderAs === 'heading') {
      return (
        <h3 className={className || 'text-lg font-semibold text-fg tracking-tight'}>
          {prefix || ''}
          {formatted}
          {suffix || ''}
        </h3>
      );
    }

    return (
      <span className={className || 'text-sm text-fg'}>
        {prefix || ''}
        {formatted}
        {suffix || ''}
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
      <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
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
            {safeLogo && <img src={safeLogo} alt={siteName} className="w-8 h-8 rounded-lg object-contain shrink-0" />}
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
                {address && (
                  <div className="flex items-start gap-2">
                    <FiMapPin className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>{address}</span>
                  </div>
                )}
                {phone && (
                  <div className="flex items-center gap-2">
                    <FiPhone className="w-3.5 h-3.5 shrink-0" />
                    <span>{phone}</span>
                  </div>
                )}
                {email && (
                  <div className="flex items-center gap-2">
                    <FiMail className="w-3.5 h-3.5 shrink-0" />
                    <span>{email}</span>
                  </div>
                )}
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
            <span>
              © {new Date().getFullYear()} {siteName}. {copyrightSuffix || 'All rights reserved.'}
            </span>
            <div className="flex flex-wrap items-center gap-4">
              <NextLink href={resolveTenantHref('/policies', tenantUrl)} className="hover:underline">
                Policies
              </NextLink>
              <NextLink href={resolveTenantHref('/faqs', tenantUrl)} className="hover:underline">
                FAQs
              </NextLink>
              <NextLink href={resolveTenantHref('/contact', tenantUrl)} className="hover:underline">
                Contact
              </NextLink>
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
