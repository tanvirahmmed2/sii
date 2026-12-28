import { migrateLegacyZonesToSlots } from 'src/lib/themes/puckMigrate';
import { sanitizeSafeUrl } from 'src/lib/themes/validation';
import { GrapesStoredDocument } from './types';
import { buildResponsiveCssForNodeId } from './responsive';

function safeParseJson(raw: any): any {
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  return raw;
}

function escapeHtmlAttr(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtmlText(raw: unknown): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Checks whether a value is a native GrapesJS stored document (`{ gjs: true, html, css }`).
 */
export function isGrapesDocument(raw: any): raw is GrapesStoredDocument {
  const obj = safeParseJson(raw);
  return Boolean(obj && typeof obj === 'object' && obj.gjs === true && typeof obj.html === 'string');
}

/**
 * Checks whether a JSON value is a legacy Craft.js serialized node graph (`{ ROOT: ... }`).
 */
export function isCraftSerializedNodes(raw: any): boolean {
  const obj = safeParseJson(raw);
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  const root = (obj as any).ROOT;
  return Boolean(
    root &&
      typeof root === 'object' &&
      root.type &&
      typeof root.type === 'object' &&
      typeof root.type.resolvedName === 'string' &&
      Array.isArray(root.nodes)
  );
}

/**
 * Checks whether a stored layout (GrapesJS, Puck, or Craft.js) contains any renderable content.
 */
export function hasLayoutContent(raw: any): boolean {
  const obj = safeParseJson(raw);
  if (!obj) return false;
  if (typeof obj === 'string') return obj.trim().length > 0;
  if (typeof obj !== 'object') return false;
  if (isGrapesDocument(obj)) return obj.html.trim().length > 0 || (Array.isArray(obj.components) && obj.components.length > 0);
  if (isCraftSerializedNodes(obj)) return Array.isArray(obj.ROOT?.nodes) && obj.ROOT.nodes.length > 0;
  return Array.isArray(obj.content) && obj.content.length > 0;
}

/**
 * Converts a legacy Craft.js serialized node graph to a Puck-like `{ root, content }` tree
 * so a single HTML/CSS serializer handles both Puck and Craft.js losslessly.
 */
function craftGraphToTree(graph: any): { root: { props: any }; content: any[] } {
  const used = new Set<string>();
  const counter = { n: 0 };
  const uid = (hint: string) => {
    const clean = String(hint || 'gjs').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'gjs';
    if (!used.has(clean)) { used.add(clean); return clean; }
    let next = `${clean}-${++counter.n}`;
    while (used.has(next)) next = `${clean}-${++counter.n}`;
    used.add(next);
    return next;
  };

  const walkNode = (nodeId: string, visited: Set<string>, depth = 0): any | null => {
    if (depth > 30 || visited.has(nodeId)) return null;
    const node = graph[nodeId];
    if (!node || typeof node !== 'object') return null;
    const type = String(node.type?.resolvedName || '');
    if (!type || type === 'CraftRootContainer' || type === 'CraftSlotContainer') return null;
    visited.add(nodeId);
    const props: Record<string, any> = node.props && typeof node.props === 'object' ? { ...node.props } : {};
    props.id = uid(String(props.id || nodeId));
    const linked = node.linkedNodes && typeof node.linkedNodes === 'object' ? node.linkedNodes : {};
    for (const [slotKey, linkedId] of Object.entries<string>(linked)) {
      const slotNode = graph[linkedId];
      const childIds = Array.isArray(slotNode?.nodes) ? slotNode.nodes : [];
      props[slotKey] = childIds.map((cid: string) => walkNode(cid, new Set(visited), depth + 1)).filter(Boolean);
    }
    return { type, props };
  };

  const rootIds = Array.isArray(graph.ROOT?.nodes) ? graph.ROOT.nodes : [];
  return {
    root: { props: graph.ROOT?.props || {} },
    content: rootIds.map((cid: string) => walkNode(cid, new Set(['ROOT']), 0)).filter(Boolean),
  };
}

function bindingAttrs(p: Record<string, any>): string {
  const parts: string[] = [];
  if (p.dataEndpoint) parts.push(`data-gjs-api-endpoint="${escapeHtmlAttr(p.dataEndpoint)}"`);
  if (p.dataFilters) parts.push(`data-gjs-api-filters="${escapeHtmlAttr(p.dataFilters)}"`);
  if (p.bindField) parts.push(`data-gjs-bind-field="${escapeHtmlAttr(p.bindField)}"`);
  if (p.bindFallback) parts.push(`data-gjs-bind-fallback="${escapeHtmlAttr(p.bindFallback)}"`);
  if (p.bindFormatter) parts.push(`data-gjs-bind-formatter="${escapeHtmlAttr(p.bindFormatter)}"`);
  if (p.hideIfEmpty === 'yes' || p.hideIfEmpty === true) parts.push('data-gjs-hide-empty="yes"');
  return parts.length ? ` ${parts.join(' ')}` : '';
}

function renderNodeToHtml(node: any, cssChunks: string[], depth = 0): string {
  if (!node || typeof node !== 'object' || depth > 30) return '';
  const type = String(node.type || '');
  const p = (node.props && typeof node.props === 'object' ? node.props : {}) as Record<string, any>;
  const safeId = String(p.id || `el-${type.toLowerCase()}-${Math.random().toString(36).slice(2, 7)}`).replace(/[^a-zA-Z0-9_-]/g, '');

  if (p.responsive) {
    const respCss = buildResponsiveCssForNodeId(safeId, p.responsive);
    if (respCss) cssChunks.push(respCss);
  }

  const renderSlot = (slotArr: any): string =>
    Array.isArray(slotArr) ? slotArr.map((ch) => renderNodeToHtml(ch, cssChunks, depth + 1)).join('\n') : '';

  const bAttrs = bindingAttrs(p);

  switch (type) {
    case 'Section':
      return `<section id="${safeId}"${p.anchorId ? ` data-anchor="${escapeHtmlAttr(p.anchorId)}"` : ''} class="w-full min-w-0 ${escapeHtmlAttr(p.paddingClass || 'py-12 sm:py-16')} ${escapeHtmlAttr(p.bgClass || '')} ${escapeHtmlAttr(p.borderClass || '')} ${escapeHtmlAttr(p.className || '')}"${bAttrs}>${renderSlot(p.content)}</section>`;

    case 'Container':
      return `<div id="${safeId}" class="${escapeHtmlAttr(p.maxWidth || 'w-full')} ${escapeHtmlAttr(p.paddingClass || 'px-4 sm:px-6 lg:px-8')} ${escapeHtmlAttr(p.className || '')}"${bAttrs}>${renderSlot(p.content)}</div>`;

    case 'FlexBox':
      return `<div id="${safeId}" class="flex w-full min-w-0 ${escapeHtmlAttr(p.direction || 'flex-row')} ${escapeHtmlAttr(p.justify || '')} ${escapeHtmlAttr(p.align || '')} ${escapeHtmlAttr(p.wrap || 'flex-wrap')} ${escapeHtmlAttr(p.gapClass || 'gap-4')} ${escapeHtmlAttr(p.className || '')}"${bAttrs}>${renderSlot(p.content)}</div>`;

    case 'GridBox':
      return `<div id="${safeId}" class="grid w-full min-w-0 ${escapeHtmlAttr(p.columns || 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3')} ${escapeHtmlAttr(p.gapClass || 'gap-5')} ${escapeHtmlAttr(p.className || '')}"${bAttrs}>${renderSlot(p.content)}</div>`;

    case 'Divider':
      return `<hr id="${safeId}" class="${escapeHtmlAttr(p.className || 'w-full border-t border-border my-6')}" />`;

    case 'Spacer':
      return `<div id="${safeId}" style="height:${escapeHtmlAttr(p.height || '24px')}" class="w-full shrink-0" aria-hidden="true"></div>`;

    case 'Heading': {
      const tag = ['h1', 'h2', 'h3', 'h4'].includes(p.level) ? p.level : 'h2';
      return `<${tag} id="${safeId}" class="${escapeHtmlAttr(p.className || 'text-2xl sm:text-3xl font-bold tracking-tight text-fg')}"${bAttrs}>${escapeHtmlText(p.text || 'Heading')}</${tag}>`;
    }

    case 'Text': {
      const tag = p.as === 'span' || p.as === 'div' ? p.as : 'p';
      return `<${tag} id="${safeId}" class="${escapeHtmlAttr(p.className || 'text-sm text-fg-muted leading-relaxed')}"${bAttrs}>${escapeHtmlText(p.text || '')}</${tag}>`;
    }

    case 'Button': {
      const vCls =
        p.variant === 'secondary'
          ? 'bg-secondary text-light hover:opacity-90'
          : p.variant === 'outline'
            ? 'border border-border bg-surface text-fg hover:bg-surface-hover'
            : p.variant === 'ghost'
              ? 'text-fg hover:bg-surface-muted'
              : 'bg-primary text-light hover:opacity-90';
      const sCls = p.size === 'sm' ? 'px-3 py-1.5 text-xs' : p.size === 'lg' ? 'px-6 py-3 text-sm' : 'px-4 py-2 text-xs sm:text-sm';
      const rawHref = String(p.href || '#');
      const hrefAttr = rawHref.includes('{{') ? rawHref : sanitizeSafeUrl(rawHref, '#');
      return `<a id="${safeId}" href="${escapeHtmlAttr(hrefAttr)}" data-gjs-href-template="${escapeHtmlAttr(rawHref)}" class="inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-all whitespace-nowrap shrink-0 ${vCls} ${sCls} ${escapeHtmlAttr(p.className || '')}"${bAttrs}>${escapeHtmlText(p.label || 'Learn More')}</a>`;
    }

    case 'Link': {
      const rawHref = String(p.href || '#');
      const hrefAttr = rawHref.includes('{{') ? rawHref : sanitizeSafeUrl(rawHref, '#');
      const target = p.openInNewTab === 'yes' ? ' target="_blank" rel="noopener noreferrer"' : '';
      const inner = p.label ? escapeHtmlText(p.label) : renderSlot(p.content);
      return `<a id="${safeId}" href="${escapeHtmlAttr(hrefAttr)}" data-gjs-href-template="${escapeHtmlAttr(rawHref)}"${target} class="${escapeHtmlAttr(p.className || 'text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1')}"${bAttrs}>${inner}</a>`;
    }

    case 'Image': {
      const rawSrc = String(p.src || '');
      const srcVal = rawSrc.includes('{{') ? rawSrc : sanitizeSafeUrl(rawSrc, '', { allowDataImage: true });
      const img = srcVal
        ? `<img id="${safeId}" src="${escapeHtmlAttr(srcVal)}" alt="${escapeHtmlAttr(p.alt || '')}" class="${escapeHtmlAttr(p.className || 'w-full h-56 object-cover rounded-xl border border-border')}" loading="lazy"${bAttrs} />`
        : `<div id="${safeId}" class="${escapeHtmlAttr(p.className || 'w-full h-48 rounded-xl border border-border bg-surface-muted flex items-center justify-center text-xs text-fg-subtle')}"${bAttrs}>${escapeHtmlText(p.alt || 'Image')}</div>`;
      if (p.href) {
        const hrefAttr = String(p.href).includes('{{') ? p.href : sanitizeSafeUrl(p.href, '#');
        return `<a href="${escapeHtmlAttr(hrefAttr)}" data-gjs-href-template="${escapeHtmlAttr(p.href)}" class="block">${img}</a>`;
      }
      return img;
    }

    case 'Badge': {
      const cls =
        p.variant === 'secondary'
          ? 'bg-secondary-soft text-secondary border-secondary-border'
          : p.variant === 'neutral'
            ? 'bg-surface-muted text-fg-muted border-border'
            : 'bg-primary-soft text-primary border-primary-border';
      return `<span id="${safeId}" class="inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold tracking-wide shrink-0 ${cls} ${escapeHtmlAttr(p.className || '')}"${bAttrs}>${escapeHtmlText(p.label || 'Notice')}</span>`;
    }

    case 'Icon':
      return `<span id="${safeId}" class="inline-flex items-center justify-center ${escapeHtmlAttr(p.sizeClass || 'w-5 h-5 text-primary')}" aria-hidden="true">★</span>`;

    case 'DynamicList':
    case 'DataList':
    case 'DataLoop': {
      const ep = escapeHtmlAttr(p.endpoint || 'home/notices');
      const limit = escapeHtmlAttr(p.limit ?? 6);
      const sort = escapeHtmlAttr(p.sort || 'desc');
      const filters = escapeHtmlAttr(p.dataFilters || '');
      const layoutCls = escapeHtmlAttr(p.layoutClass || 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5');
      const itemCls = escapeHtmlAttr(p.itemClassName || 'rounded-xl border border-border bg-surface p-5 flex flex-col gap-2 min-w-0');
      const emptyTxt = escapeHtmlAttr(p.emptyText || 'No records available right now.');
      const tplHtml = renderSlot(p.itemTemplate);
      return `<div id="${safeId}" data-gjs-dynamic-list="true" data-gjs-api-endpoint="${ep}" data-gjs-limit="${limit}" data-gjs-sort="${sort}" data-gjs-api-filters="${filters}" data-gjs-layout-class="${layoutCls}" data-gjs-item-class="${itemCls}" data-gjs-empty-text="${emptyTxt}" class="w-full space-y-4 min-w-0"><div data-gjs-item-template="true" class="${layoutCls}"><div class="${itemCls}">${tplHtml || '<div class="text-sm font-semibold text-fg" data-gjs-bind-field="title">{{ item.title }}</div>'}</div></div></div>`;
    }

    case 'DynamicField':
    case 'DataField': {
      const ep = p.endpoint ? ` data-gjs-api-endpoint="${escapeHtmlAttr(p.endpoint)}"` : '';
      const field = escapeHtmlAttr(p.bindField || p.field || 'title');
      const renderAs = escapeHtmlAttr(p.renderAs || 'text');
      const fmt = escapeHtmlAttr(p.bindFormatter || p.dateFormat || '');
      const fb = escapeHtmlAttr(p.bindFallback || p.fallback || '');
      const prefix = escapeHtmlText(p.prefix || '');
      const suffix = escapeHtmlText(p.suffix || '');
      const hrefTpl = escapeHtmlAttr(p.href || p.hrefTemplate || '');
      const cls = escapeHtmlAttr(p.className || 'text-sm text-fg');
      const inner = `${prefix}{{ item.${field} }}${suffix}`;
      if (renderAs === 'heading') {
        return `<h3 id="${safeId}" data-gjs-bind-field="${field}" data-gjs-render-as="heading" data-gjs-bind-formatter="${fmt}" data-gjs-bind-fallback="${fb}"${ep} class="${cls}">${inner}</h3>`;
      }
      if (renderAs === 'badge') {
        return `<span id="${safeId}" data-gjs-bind-field="${field}" data-gjs-render-as="badge" data-gjs-bind-formatter="${fmt}" data-gjs-bind-fallback="${fb}"${ep} class="${cls}">${inner}</span>`;
      }
      if (renderAs === 'link') {
        return `<a id="${safeId}" href="${hrefTpl || '#'}" data-gjs-href-template="${hrefTpl}" data-gjs-bind-field="${field}" data-gjs-render-as="link" data-gjs-bind-formatter="${fmt}" data-gjs-bind-fallback="${fb}"${ep} class="${cls}">${inner}</a>`;
      }
      if (renderAs === 'image') {
        return `<img id="${safeId}" src="" alt="" data-gjs-bind-field="${field}" data-gjs-render-as="image" data-gjs-bind-fallback="${fb}"${ep} class="${cls}" loading="lazy" />`;
      }
      if (renderAs === 'pdf') {
        return `<div id="${safeId}" data-gjs-bind-field="${field}" data-gjs-render-as="pdf" data-gjs-bind-fallback="${fb}"${ep} class="w-full"></div>`;
      }
      return `<span id="${safeId}" data-gjs-bind-field="${field}" data-gjs-render-as="text" data-gjs-bind-formatter="${fmt}" data-gjs-bind-fallback="${fb}"${ep} class="${cls}">${inner}</span>`;
    }

    case 'Navbar': {
      const links: any[] = Array.isArray(p.links) ? p.links : [];
      const navLinksHtml = links
        .map((entry) => {
          if (entry?.type === 'dropdown' && Array.isArray(entry.children) && entry.children.length > 0) {
            const sub = entry.children
              .map(
                (ch: any) =>
                  `<a href="${escapeHtmlAttr(sanitizeSafeUrl(ch?.href || '#', '#'))}" class="block px-3.5 py-2 text-xs font-medium text-fg hover:bg-surface-hover">${escapeHtmlText(ch?.label || 'Link')}</a>`
              )
              .join('');
            return `<div class="relative gjs-nav-dropdown" data-gjs-nav-dropdown="true"><button type="button" data-gjs-dropdown-toggle="true" class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold hover:bg-surface-muted whitespace-nowrap">${escapeHtmlText(entry.label || 'Menu')} ▾</button><div data-gjs-dropdown-menu="true" class="hidden absolute top-full left-0 pt-1.5 z-50 min-w-[200px]"><div class="rounded-xl border border-border bg-surface text-fg shadow-xl py-1.5 overflow-hidden">${sub}</div></div></div>`;
          }
          return `<a href="${escapeHtmlAttr(sanitizeSafeUrl(entry?.href || '#', '#'))}" class="px-2.5 py-1.5 rounded-md text-xs font-semibold hover:bg-surface-muted whitespace-nowrap">${escapeHtmlText(entry?.label || 'Link')}</a>`;
        })
        .join('');
      const announcement = p.announcementText
        ? `<div class="${escapeHtmlAttr(p.announcementClassName || 'bg-primary text-light text-[11px] py-1.5 px-4 text-center font-medium')}">${escapeHtmlText(p.announcementText)}</div>`
        : '';
      return `<header id="${safeId}" class="${p.sticky === 'no' ? 'relative' : 'sticky top-0'} z-40 w-full ${escapeHtmlAttr(p.className || 'bg-surface/90 backdrop-blur-md border-b border-border text-fg')}">${announcement}<div class="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3"><a href="/" class="flex items-center gap-2.5 min-w-0 shrink font-bold text-sm sm:text-base tracking-tight" data-gjs-site-brand="true">${escapeHtmlText(p.brandName || 'Campus Portal')}</a><nav class="hidden lg:flex items-center gap-1">${navLinksHtml}</nav><div class="flex items-center gap-2 shrink-0">${p.portalLabel ? `<a href="${escapeHtmlAttr(sanitizeSafeUrl(p.portalHref || '/auth/access', '/auth/access'))}" class="hidden sm:inline-flex px-3 py-1.5 rounded-lg border border-border text-xs font-semibold hover:bg-surface-muted whitespace-nowrap">${escapeHtmlText(p.portalLabel)}</a>` : ''}${p.ctaLabel ? `<a href="${escapeHtmlAttr(sanitizeSafeUrl(p.ctaHref || '/pay', '/pay'))}" class="hidden md:inline-flex px-3 py-1.5 rounded-lg bg-primary text-light text-xs font-semibold hover:opacity-90 whitespace-nowrap">${escapeHtmlText(p.ctaLabel)}</a>` : ''}<button type="button" data-gjs-sidebar-toggle="true" class="lg:hidden p-2 rounded-lg border border-border hover:bg-surface-muted" aria-label="Open menu">☰</button></div></div></header>`;
    }

    case 'Sidebar': {
      const links: any[] = Array.isArray(p.links) ? p.links : [];
      const itemsHtml = links
        .map(
          (it) =>
            `<a href="${escapeHtmlAttr(sanitizeSafeUrl(it?.href || '#', '#'))}" class="block px-3 py-2 rounded-lg text-xs font-medium text-fg hover:bg-surface-hover">${escapeHtmlText(it?.label || 'Link')}</a>`
        )
        .join('');
      return `<aside id="${safeId}" data-position="${escapeHtmlAttr(p.position || 'right')}" class="w-full h-full flex flex-col ${escapeHtmlAttr(p.className || 'bg-surface text-fg')}"><div class="px-4 py-3.5 border-b border-border flex items-center justify-between"><span class="text-sm font-bold" data-gjs-site-brand="true">Menu</span><button type="button" data-gjs-sidebar-close="true" class="p-1.5 rounded-lg border border-border">✕</button></div><div class="flex-1 overflow-y-auto p-3 space-y-1">${itemsHtml}</div></aside>`;
    }

    case 'Footer': {
      const cols: any[] = Array.isArray(p.columns) ? p.columns : [];
      const colsHtml = cols
        .map((col) => {
          const rows = String(col?.linksText || '')
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)
            .map((line) => {
              const [lbl, href = '#'] = line.split('|');
              return `<li><a href="${escapeHtmlAttr(sanitizeSafeUrl(href.trim(), '#'))}" class="opacity-75 hover:opacity-100 hover:underline">${escapeHtmlText(lbl.trim())}</a></li>`;
            })
            .join('');
          return `<div class="space-y-3"><h4 class="text-xs font-bold uppercase tracking-wider opacity-90">${escapeHtmlText(col?.heading || '')}</h4><ul class="space-y-1.5 text-xs">${rows}</ul></div>`;
        })
        .join('');
      return `<footer id="${safeId}" class="w-full ${escapeHtmlAttr(p.className || 'bg-surface border-t border-border text-fg')}"><div class="w-full px-4 sm:px-6 lg:px-8 py-12 space-y-10"><div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8"><div class="lg:col-span-2 space-y-3"><div class="text-lg font-bold tracking-tight" data-gjs-site-brand="true">Campus Portal</div><p class="text-xs opacity-80 leading-relaxed max-w-sm">${escapeHtmlText(p.tagline || '')}</p></div>${colsHtml}</div><div class="pt-6 border-t border-border/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs opacity-75"><span>© ${new Date().getFullYear()} ${escapeHtmlText(p.copyrightSuffix || 'All rights reserved.')}</span><div class="flex flex-wrap items-center gap-4"><a href="/policies" class="hover:underline">Policies</a><a href="/faqs" class="hover:underline">FAQs</a><a href="/contact" class="hover:underline">Contact</a></div></div></div></footer>`;
    }

    case 'CardCanvas':
      return `<div id="${safeId}" style="width:${escapeHtmlAttr(p.widthCss || '100%')};height:${escapeHtmlAttr(p.heightCss || 'auto')};background-color:${escapeHtmlAttr(p.bgColor || '#ffffff')};border:${Number(p.borderWidth ?? 1)}px solid ${escapeHtmlAttr(p.borderColor || '#cbd5e1')};border-radius:${Number(p.borderRadius ?? 12)}px;padding:${escapeHtmlAttr(p.paddingCss || '16px')}" class="${escapeHtmlAttr(p.className || '')}">${renderSlot(p.content)}</div>`;

    case 'TextLayer':
      return `<div id="${safeId}" style="font-size:${Number(p.fontSize || 12)}px;color:${escapeHtmlAttr(p.color || '#0f172a')};font-weight:${escapeHtmlAttr(p.fontWeight || '400')};text-align:${escapeHtmlAttr(p.align || 'left')}">${escapeHtmlText(p.field ? `{{${p.field}}}` : p.text || '')}</div>`;

    case 'ImageLayer':
      return `<img id="${safeId}" src="${escapeHtmlAttr(sanitizeSafeUrl(p.src || '', '', { allowDataImage: true }))}" alt="${escapeHtmlAttr(p.alt || '')}" style="width:${escapeHtmlAttr(p.widthCss || '64px')};height:${escapeHtmlAttr(p.heightCss || '64px')};object-fit:${escapeHtmlAttr(p.objectFit || 'cover')};border-radius:${Number(p.borderRadius || 0)}px" />`;

    case 'QrLayer':
      return `<div id="${safeId}" data-gjs-qr="${escapeHtmlAttr(p.field || p.value || '{{qr_code}}')}" style="width:${Number(p.sizePx || 64)}px;height:${Number(p.sizePx || 64)}px;border:1px solid #cbd5e1;display:flex;align-items:center;justify-content:center;font-size:9px;color:#475569;background:#fff">QR</div>`;

    case 'BarcodeLayer':
      return `<div id="${safeId}" data-gjs-barcode="${escapeHtmlAttr(p.field || p.value || '{{barcode}}')}" style="height:${Number(p.heightPx || 32)}px;padding:4px 8px;border:1px solid #cbd5e1;display:inline-flex;align-items:center;font-family:monospace;font-size:10px;background:#fff">||||| ${escapeHtmlText(p.field || p.value || 'BARCODE')} |||||</div>`;

    case 'SignatureLayer':
      return `<div id="${safeId}" style="display:inline-flex;flex-direction:column;align-items:center;gap:2px;font-size:10px;color:#334155"><div style="width:120px;border-bottom:1px solid #334155;height:20px"></div><span>${escapeHtmlText(p.label || 'Authorized Signature')}</span></div>`;

    case 'ShapeLayer':
      return `<div id="${safeId}" style="width:${escapeHtmlAttr(p.widthCss || '60px')};height:${escapeHtmlAttr(p.heightCss || '60px')};background:${escapeHtmlAttr(p.bgColor || '#2563eb')};border-radius:${p.shape === 'circle' ? '9999px' : `${Number(p.borderRadius || 6)}px`}"></div>`;

    default:
      if (Array.isArray(p.content)) {
        return `<div id="${safeId}" class="${escapeHtmlAttr(p.className || '')}"${bAttrs}>${renderSlot(p.content)}</div>`;
      }
      return p.text ? `<div id="${safeId}" class="${escapeHtmlAttr(p.className || '')}"${bAttrs}>${escapeHtmlText(p.text)}</div>` : '';
  }
}

/**
 * Losslessly converts ANY stored layout (GrapesJS, Puck, Craft.js, or raw HTML string)
 * into a native `GrapesStoredDocument` (`{ gjs: true, html, css }`).
 */
export function toGrapesDocument(raw: any): GrapesStoredDocument {
  const parsed = safeParseJson(raw);
  if (!parsed) return { gjs: true, html: '', css: '' };

  if (typeof parsed === 'string') {
    return { gjs: true, html: parsed, css: '' };
  }

  if (isGrapesDocument(parsed)) {
    return {
      gjs: true,
      html: parsed.html || '',
      css: parsed.css || '',
      components: Array.isArray(parsed.components) ? parsed.components : undefined,
      styles: Array.isArray(parsed.styles) ? parsed.styles : undefined,
      assets: Array.isArray(parsed.assets) ? parsed.assets : undefined,
    };
  }

  const tree = isCraftSerializedNodes(parsed) ? craftGraphToTree(parsed) : migrateLegacyZonesToSlots(parsed);
  const cssChunks: string[] = [];
  const items = Array.isArray(tree?.content) ? tree.content : [];
  const html = items.map((item: any) => renderNodeToHtml(item, cssChunks, 0)).join('\n');

  return {
    gjs: true,
    html,
    css: cssChunks.join('\n'),
  };
}

/**
 * Extracts all data-binding nodes (`DynamicList` / `data-gjs-api-endpoint`) from GrapesJS,
 * Puck, or Craft.js stored layouts so SSR `dataBatchResolver.ts` prefetches live DB records.
 */
export function extractAllLayoutNodes(raw: any): Array<{ type: string; props: Record<string, any> }> {
  const obj = safeParseJson(raw);
  if (!obj || typeof obj !== 'object') return [];

  if (isGrapesDocument(obj)) {
    const out: Array<{ type: string; props: Record<string, any> }> = [];
    const html = String(obj.html || '');
    const re = /data-gjs-api-endpoint\s*=\s*"([^"]+)"([^>]*)/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html)) !== null) {
      const endpoint = m[1].trim();
      const rest = m[2] || '';
      const limitMatch = rest.match(/data-gjs-limit\s*=\s*"([^"]+)"/i);
      const sortMatch = rest.match(/data-gjs-sort\s*=\s*"([^"]+)"/i);
      const isList = /data-gjs-dynamic-list\s*=\s*"true"/i.test(rest) || /data-gjs-dynamic-list/i.test(html.slice(Math.max(0, m.index - 40), m.index + m[0].length));
      out.push({
        type: isList ? 'DynamicList' : 'DynamicField',
        props: {
          endpoint,
          dataEndpoint: endpoint,
          limit: limitMatch ? Number(limitMatch[1]) || 10 : 10,
          sort: sortMatch ? sortMatch[1] : 'desc',
        },
      });
    }
    return out;
  }

  if (isCraftSerializedNodes(obj)) {
    const out: Array<{ type: string; props: Record<string, any> }> = [];
    for (const [id, node] of Object.entries<any>(obj)) {
      if (!node || typeof node !== 'object' || id === 'ROOT') continue;
      const resolvedName = node.type?.resolvedName;
      if (!resolvedName || resolvedName === 'CraftSlotContainer' || resolvedName === 'CraftRootContainer') continue;
      out.push({ type: resolvedName, props: node.props && typeof node.props === 'object' ? node.props : {} });
    }
    return out;
  }

  const out: Array<{ type: string; props: Record<string, any> }> = [];
  const walk = (items: any, depth = 0) => {
    if (depth > 25 || !Array.isArray(items)) return;
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      if (typeof item.type === 'string') {
        out.push({ type: item.type, props: item.props && typeof item.props === 'object' ? item.props : {} });
      }
      if (item.props && typeof item.props === 'object') {
        for (const val of Object.values(item.props)) {
          if (Array.isArray(val) && val.some((x) => x && typeof x === 'object' && typeof x.type === 'string')) {
            walk(val, depth + 1);
          }
        }
      }
    }
  };
  walk(obj.content);
  if (obj.zones && typeof obj.zones === 'object') {
    for (const z of Object.values(obj.zones)) walk(z, 1);
  }
  return out;
}

const MERGE_TAG_SYNONYMS: Record<string, string[]> = {
  '{{student_id}}': ['{{registration_no}}', '{{student_unique_id}}', '{{card_number}}'],
  '{{teacher_id}}': ['{{employee_id}}', '{{card_number}}'],
  '{{officer_id}}': ['{{employee_id}}', '{{card_number}}'],
  '{{department_name}}': ['{{department}}'],
  '{{institution_name}}': ['{{school_name}}', '{{company_name}}'],
  '{{institution_logo}}': ['{{school_logo}}', '{{company_logo}}'],
  '{{barcode}}': ['{{card_number}}', '{{student_id}}', '{{employee_id}}', '{{registration_no}}'],
  '{{qr_code}}': ['{{card_number}}', '{{certificate_no}}', '{{receipt_no}}'],
  '{{guardian_name}}': ['{{father_name}}', '{{parent_name}}'],
};

/**
 * Builds an XSS-safe HTML table for admit card exam routines (every cell is HTML-escaped).
 */
export function buildExamRoutineTableHtml(
  rows: Array<{
    exam_date?: string | null;
    date?: string | null;
    start_time?: string | null;
    end_time?: string | null;
    time?: string | null;
    subject_code?: string | null;
    code?: string | null;
    subject_name?: string | null;
    title?: string | null;
    room_number?: string | null;
    room?: string | null;
    mark?: string | number | null;
  }>,
  accentColor = '#1e293b'
): string {
  const safeAccent = /^#[0-9a-fA-F]{3,8}$/.test(accentColor) ? accentColor : '#1e293b';
  if (!Array.isArray(rows) || rows.length === 0) {
    return `<table style="width:100%;border-collapse:collapse;font-size:11px;border:1px solid #cbd5e1;"><thead><tr style="background:${safeAccent};color:#ffffff;"><th style="padding:6px 8px;text-align:center;width:34px;border:1px solid #cbd5e1;">SL</th><th style="padding:6px 8px;text-align:left;border:1px solid #cbd5e1;">Date</th><th style="padding:6px 8px;text-align:left;border:1px solid #cbd5e1;">Time</th><th style="padding:6px 8px;text-align:left;border:1px solid #cbd5e1;">Subject</th><th style="padding:6px 8px;text-align:center;border:1px solid #cbd5e1;">Room / Marks</th></tr></thead><tbody><tr><td colspan="5" style="padding:10px 8px;text-align:center;color:#64748b;border:1px solid #e2e8f0;">Exam routine will be published here once scheduled.</td></tr></tbody></table>`;
  }
  const hasMarks = rows.some((r) => r.mark !== undefined && r.mark !== null && r.mark !== '' && !r.room_number && !r.room);
  const body = rows
    .map((r, i) => {
      const dateRaw = r.exam_date || r.date || 'TBA';
      const timeRaw = r.time || (r.start_time && r.end_time ? `${r.start_time} - ${r.end_time}` : r.start_time || 'TBA');
      const codePrefix = r.subject_code || r.code ? `(${escapeHtmlText(r.subject_code || r.code)}) ` : '';
      const subjRaw = r.subject_name || r.title || 'Subject';
      const tailRaw = hasMarks ? (r.mark ?? '—') : (r.room_number || r.room || (r.mark ?? 'Hall'));
      const bg = i % 2 === 1 ? '#f8fafc' : '#ffffff';
      return `<tr style="background:${bg};"><td style="padding:6px 8px;text-align:center;border:1px solid #e2e8f0;font-family:monospace;">${i + 1}</td><td style="padding:6px 8px;border:1px solid #e2e8f0;white-space:nowrap;">${escapeHtmlText(dateRaw)}</td><td style="padding:6px 8px;border:1px solid #e2e8f0;white-space:nowrap;">${escapeHtmlText(timeRaw)}</td><td style="padding:6px 8px;border:1px solid #e2e8f0;font-weight:600;">${codePrefix}${escapeHtmlText(subjRaw)}</td><td style="padding:6px 8px;text-align:center;border:1px solid #e2e8f0;white-space:nowrap;">${escapeHtmlText(tailRaw)}</td></tr>`;
    })
    .join('');
  return `<table style="width:100%;border-collapse:collapse;font-size:11px;border:1px solid #cbd5e1;"><thead><tr style="background:${safeAccent};color:#ffffff;"><th style="padding:6px 8px;text-align:center;width:34px;border:1px solid #cbd5e1;">SL</th><th style="padding:6px 8px;text-align:left;border:1px solid #cbd5e1;">Date</th><th style="padding:6px 8px;text-align:left;border:1px solid #cbd5e1;">Time</th><th style="padding:6px 8px;text-align:left;border:1px solid #cbd5e1;">Subject</th><th style="padding:6px 8px;text-align:center;border:1px solid #cbd5e1;">${hasMarks ? 'Marks' : 'Room'}</th></tr></thead><tbody>${body}</tbody></table>`;
}

/**
 * Interpolates merge tags (`{{student_name}}`, etc.) safely inside a GrapesJS document
 * (or auto-converts Puck/Craft.js first), including synonym fallbacks across all panels.
 */
export function interpolateLayoutData(raw: any, replacements: Record<string, any>): GrapesStoredDocument {
  const doc = toGrapesDocument(raw);
  let html = doc.html;
  const rawObj = replacements || {};
  const normalized: Record<string, string> = {};
  let routineHtml: string | null = null;

  for (const [rk, rv] of Object.entries(rawObj)) {
    const cleanKey = rk.replace(/^\{\{|\}\}$/g, '');
    if (cleanKey === 'exam_routine_table' && typeof rv === 'string' && rv.trim().startsWith('<table')) {
      routineHtml = rv;
      continue;
    }
    if ((cleanKey === 'exam_schedules' || cleanKey === 'schedules' || cleanKey === 'exam_subjects') && Array.isArray(rv)) {
      routineHtml = buildExamRoutineTableHtml(rv);
      continue;
    }
    const token = rk.startsWith('{{') ? rk : `{{${rk}}}`;
    normalized[token] = rv === null || rv === undefined ? '' : escapeHtmlText(rv);
  }
  // Apply explicit replacements first
  for (const [token, clean] of Object.entries(normalized)) {
    if (html.includes(token)) html = html.split(token).join(clean);
  }
  // Replace structured exam routine table safely (rendered through allowlist sanitizeHtml downstream)
  if (routineHtml && html.includes('{{exam_routine_table}}')) {
    html = html.split('{{exam_routine_table}}').join(routineHtml);
  }
  // Apply synonym fallbacks for any remaining unresolved tags
  for (const [target, sources] of Object.entries(MERGE_TAG_SYNONYMS)) {
    if (!html.includes(target)) continue;
    const hit = sources.find((s) => normalized[s]);
    if (hit) html = html.split(target).join(normalized[hit]);
  }
  return { ...doc, html };
}
