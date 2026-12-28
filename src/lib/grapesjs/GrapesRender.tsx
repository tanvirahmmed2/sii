'use client';
import React, { useContext, useEffect, useMemo, useRef } from 'react';
import { sanitizeHtml } from 'src/lib/security/sanitizeHtml';
import { scopeCssToContainer } from 'src/lib/themes/engine/templateEngine';
import { sanitizeSafeUrl } from 'src/lib/themes/validation';
import { fetchTenantPublicApiCached, seedTenantPublicApiCache } from 'src/lib/themes/liveApiFetchCache';
import { TenantWebsiteContext } from 'src/component/helper/WebsiteContext';
import { useSafeHomeRouteParams } from 'src/component/themes/TenantRouteParamsContext';
import { generateQrMatrix } from 'src/lib/templates/qrGenerator';
import { buildExamRoutineTableHtml, toGrapesDocument } from './converter';

const PHOTO_SVG_FALLBACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 100'%3E%3Crect width='80' height='100' fill='%23e2e8f0'/%3E%3Ccircle cx='40' cy='36' r='16' fill='%2394a3b8'/%3E%3Cpath d='M14 88c0-16 11-26 26-26s26 10 26 26' fill='%2394a3b8'/%3E%3C/svg%3E";
const LOGO_SVG_FALLBACK =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='10' fill='%23eff6ff'/%3E%3Cpath d='M32 14 12 24l20 10 20-10-20-10Z' fill='%231e3a8a'/%3E%3Cpath d='M18 31v10l14 7 14-7V31l-14 7-14-7Z' fill='%232563eb'/%3E%3C/svg%3E";

function buildQrSvg(text: string): string {
  const matrix = generateQrMatrix(text || 'VERIFY');
  const size = matrix.length;
  const rects: string[] = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (matrix[r][c]) rects.push(`<rect x="${c}" y="${r}" width="1" height="1" fill="#0f172a"/>`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${size + 2} ${size + 2}" style="width:100%;height:100%;display:block;background:#ffffff;shape-rendering:crispEdges">${rects.join('')}</svg>`;
}

function buildBarcodeSvg(code: string): string {
  const clean = String(code || 'ID-0000').replace(/[^A-Za-z0-9-]/g, '') || 'ID-0000';
  const bars: string[] = [];
  let x = 2;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean.charCodeAt(i);
    for (let b = 0; b < 4; b++) {
      const w = ((ch >> b) & 1) === 1 ? 2 : 1;
      if (b % 2 === 0) bars.push(`<rect x="${x}" y="0" width="${w}" height="18" fill="#0f172a"/>`);
      x += w + 1;
    }
  }
  const safeLabel = clean.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.max(40, x + 2)} 24" preserveAspectRatio="xMidYMid meet" style="width:100%;height:100%;display:block;background:#ffffff">${bars.join('')}<text x="${Math.max(20, (x + 2) / 2)}" y="23" text-anchor="middle" font-family="monospace" font-size="4.5" fill="#0f172a">${safeLabel}</text></svg>`;
}
import {
  formatBoundValue,
  getSafePath,
  isAllowedPublicEndpoint,
  resolveBindingExpression,
} from './dataContext';

const GJS_SCOPE_CLASS = 'gjs-render-scope';

function extractList(payload: any): any[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.items)) return payload.items;
  for (const key of ['notices', 'events', 'news', 'courses', 'teachers', 'awards', 'clubs', 'departments', 'classes', 'officers', 'board_members', 'alumni', 'faqs', 'policies', 'facilities', 'hostels', 'gallery', 'heads']) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  return [];
}

function hydrateTemplateNode(
  rootEl: HTMLElement,
  item: Record<string, any> | null,
  data: Record<string, any> | null,
  params: Record<string, string>,
  tenantUrl?: (p: string) => string
) {
  const resolveHref = (raw: string) => {
    const interpolated = resolveBindingExpression(raw, { item, data, params });
    const safe = sanitizeSafeUrl(interpolated, '#');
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
  };

  // Resolve bound fields inside elements
  const boundEls = Array.from(rootEl.querySelectorAll<HTMLElement>('[data-gjs-bind-field]'));
  for (const el of boundEls) {
    const rawKey = el.getAttribute('data-gjs-bind-field') || '';
    const cleanedKey = rawKey.replace(/^(item|data|params)\./, '');
    const fmt = el.getAttribute('data-gjs-bind-formatter') || '';
    const fb = el.getAttribute('data-gjs-bind-fallback') || '';
    const hideEmpty = el.getAttribute('data-gjs-hide-empty') === 'yes';
    const renderAs = el.getAttribute('data-gjs-render-as') || '';

    const rawVal = rawKey.startsWith('data.')
      ? getSafePath(data, cleanedKey)
      : rawKey.startsWith('params.')
        ? getSafePath(params, cleanedKey)
        : getSafePath(item, cleanedKey) ?? getSafePath(data, cleanedKey);

    const formatted = formatBoundValue(rawVal, fmt);
    if (!formatted && hideEmpty) {
      el.style.display = 'none';
      continue;
    }
    const finalVal = formatted || fb;

    if (renderAs === 'image' || el.tagName === 'IMG') {
      const safeImg = sanitizeSafeUrl(finalVal, '', { allowDataImage: true });
      if (safeImg && el.tagName === 'IMG') {
        el.setAttribute('src', safeImg);
      } else if (!safeImg && hideEmpty) {
        el.style.display = 'none';
      }
    } else if (renderAs === 'pdf') {
      const safePdf = sanitizeSafeUrl(finalVal, '');
      if (safePdf && safePdf !== '#') {
        el.innerHTML = `<a href="${safePdf.replace(/"/g, '&quot;')}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:6px;padding:8px 14px;border-radius:8px;background:var(--primary,#2563eb);color:#fff;font-size:12px;font-weight:600;text-decoration:none;">Download PDF</a>`;
      }
    } else {
      el.textContent = finalVal;
    }
  }

  // Resolve dynamic routes
  const linkEls = Array.from(rootEl.querySelectorAll<HTMLAnchorElement>('a[data-gjs-href-template]'));
  for (const a of linkEls) {
    const tpl = a.getAttribute('data-gjs-href-template') || '#';
    a.setAttribute('href', resolveHref(tpl));
  }

  // Resolve leftover `{{ ... }}` placeholders safely in text nodes (never innerHTML!)
  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
  let cur: Node | null;
  while ((cur = walker.nextNode())) {
    if (cur.nodeValue && cur.nodeValue.includes('{{')) {
      cur.nodeValue = resolveBindingExpression(cur.nodeValue, { item, data, params });
    }
  }
}

export interface GrapesRenderProps {
  data: any;
  initialDataMap?: Record<string, any>;
  routeParams?: Record<string, string>;
  previewWebsiteId?: number;
  className?: string;
  onCloseDrawer?: () => void;
}

/**
 * Production renderer for GrapesJS stored documents (auto-converts legacy Puck/Craft.js).
 * Strictly sanitizes HTML via allowlist `sanitizeHtml()` and scopes CSS under `.gjs-render-scope`.
 */
export function GrapesRender({
  data,
  initialDataMap,
  routeParams,
  previewWebsiteId,
  className = '',
  onCloseDrawer,
}: GrapesRenderProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const websiteCtx = useContext<any>(TenantWebsiteContext) || {};
  const ctxRouteParams = useSafeHomeRouteParams() || {};
  const effectiveParams = routeParams || ctxRouteParams;

  if (initialDataMap) {
    seedTenantPublicApiCache(initialDataMap);
  }

  const doc = useMemo(() => toGrapesDocument(data), [data]);
  const safeHtml = useMemo(() => sanitizeHtml(doc.html || ''), [doc.html]);
  const scopedCss = useMemo(
    () => scopeCssToContainer(doc.css || '', `.${GJS_SCOPE_CLASS}`),
    [doc.css]
  );

  // Hydrate dynamic lists, API fields, site branding, and interactive dropdown/sidebar toggles
  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const siteName = websiteCtx?.website?.name || websiteCtx?.websiteSettings?.school_name;
    if (siteName) {
      root.querySelectorAll('[data-gjs-site-brand="true"]').forEach((el) => {
        el.textContent = String(siteName);
      });
    }

    // Hydrate institution branding/contact shortcut tags from cached `/api/[domain]/home/institution-info`
    const hasSiteShortcut = root.querySelector(
      '[data-gjs-site-logo="true"], [data-gjs-site-address="true"], [data-gjs-site-email="true"], [data-gjs-site-phone="true"], [data-gjs-site-brand="true"]'
    );
    if (hasSiteShortcut) {
      const infoUrl = typeof websiteCtx.getApiEndpoint === 'function'
        ? websiteCtx.getApiEndpoint('home/institution-info')
        : `/api/preview/home/institution-info${previewWebsiteId ? `?websiteId=${previewWebsiteId}` : ''}`;
      fetchTenantPublicApiCached(infoUrl)
        .then((payload) => {
          const info = payload?.institution || payload?.data || payload;
          if (!info || typeof info !== 'object') return;
          if (info.name) {
            root.querySelectorAll('[data-gjs-site-brand="true"]').forEach((el) => {
              el.textContent = String(info.name);
            });
          }
          if (info.logo_url || info.logo) {
            const safeLogo = sanitizeSafeUrl(String(info.logo_url || info.logo), '', { allowDataImage: true });
            if (safeLogo) {
              root.querySelectorAll<HTMLImageElement>('[data-gjs-site-logo="true"]').forEach((img) => {
                img.src = safeLogo;
                img.alt = String(info.name || 'Institution Logo');
                img.style.display = '';
              });
            }
          }
          if (info.address) {
            root.querySelectorAll('[data-gjs-site-address="true"]').forEach((el) => {
              el.textContent = String(info.address);
            });
          }
          if (info.email) {
            root.querySelectorAll('[data-gjs-site-email="true"]').forEach((el) => {
              el.textContent = String(info.email);
            });
          }
          if (info.phone) {
            root.querySelectorAll('[data-gjs-site-phone="true"]').forEach((el) => {
              el.textContent = String(info.phone);
            });
          }
        })
        .catch(() => {});
    }

    // Hydrate real scannable QR codes on ID cards, certificates, TCs, receipts, admit cards
    root.querySelectorAll<HTMLElement>('[data-gjs-qr]').forEach((el) => {
      const qrVal = el.getAttribute('data-gjs-qr') || el.textContent?.trim() || 'VERIFY';
      const cleanVal = qrVal.includes('{{') ? 'https://cricen.com/verify' : qrVal;
      el.innerHTML = buildQrSvg(cleanVal);
      el.style.padding = '2px';
      el.style.background = '#ffffff';
    });

    // Hydrate crisp vector barcodes on ID cards
    root.querySelectorAll<HTMLElement>('[data-gjs-barcode]').forEach((el) => {
      const bcVal = el.getAttribute('data-gjs-barcode') || el.textContent?.replace(/\|/g, '').trim() || 'ID-0000';
      const cleanVal = bcVal.includes('{{') ? 'ID-0000' : bcVal;
      el.innerHTML = buildBarcodeSvg(cleanVal);
      el.style.padding = '1px 2px';
      el.style.background = '#ffffff';
    });

    // Hydrate unresolved `{{exam_routine_table}}` placeholders with a clean sample routine in preview/editor
    root.querySelectorAll<HTMLElement>('[data-gjs-exam-routine]').forEach((el) => {
      if (el.querySelector('table')) return;
      const accent = el.getAttribute('data-gjs-exam-routine') || '#1e293b';
      const txt = el.textContent || '';
      if (!txt.trim() || txt.includes('{{exam_routine_table}}')) {
        el.innerHTML = buildExamRoutineTableHtml([
          { exam_date: '18 Dec 2026', start_time: '10:00 AM', end_time: '01:00 PM', subject_code: 'ENG-101', subject_name: 'English Literature', room_number: 'Hall A' },
          { exam_date: '20 Dec 2026', start_time: '10:00 AM', end_time: '01:00 PM', subject_code: 'MTH-102', subject_name: 'Mathematics', room_number: 'Hall A' },
          { exam_date: '22 Dec 2026', start_time: '10:00 AM', end_time: '01:00 PM', subject_code: 'SCI-103', subject_name: 'General Science', room_number: 'Hall B' },
        ], accent);
      }
    });

    // Replace unresolved `{{...}}` image srcs cleanly with inline SVG placeholders
    root.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
      const rawSrc = img.getAttribute('src') || '';
      const isLogo = img.getAttribute('data-role') === 'logo' || /logo|crest|emblem/i.test(img.alt || '');
      const fallback = isLogo ? LOGO_SVG_FALLBACK : PHOTO_SVG_FALLBACK;
      if (!rawSrc || rawSrc.includes('{{')) {
        img.src = fallback;
      } else {
        img.onerror = () => {
          img.onerror = null;
          img.src = fallback;
        };
      }
    });

    // Dynamic list hydration
    const lists = Array.from(root.querySelectorAll<HTMLElement>('[data-gjs-dynamic-list="true"]'));
    let alive = true;

    for (const listEl of lists) {
      const rawEp = listEl.getAttribute('data-gjs-api-endpoint') || '';
      if (!isAllowedPublicEndpoint(rawEp)) continue;
      const limit = listEl.getAttribute('data-gjs-limit') || '6';
      const sort = listEl.getAttribute('data-gjs-sort') || 'desc';
      const filters = listEl.getAttribute('data-gjs-api-filters') || '';
      const emptyText = listEl.getAttribute('data-gjs-empty-text') || 'No records available right now.';
      const tplWrap = listEl.querySelector<HTMLElement>('[data-gjs-item-template="true"]');
      const protoCard = tplWrap?.firstElementChild as HTMLElement | null;
      if (!tplWrap || !protoCard) continue;

      const templateClone = protoCard.cloneNode(true) as HTMLElement;
      const qs = new URLSearchParams();
      if (limit) qs.set('limit', limit);
      if (sort) qs.set('sort', sort);
      if (filters) {
        const fp = new URLSearchParams(resolveBindingExpression(filters, { params: effectiveParams }));
        fp.forEach((v, k) => { if (k && v) qs.set(k, v); });
      }
      const sep = rawEp.includes('?') ? '&' : '?';
      const fullPath = `${rawEp.replace(/^\/+/, '')}${qs.toString() ? `${sep}${qs.toString()}` : ''}`;
      const apiUrl = typeof websiteCtx.getApiEndpoint === 'function'
        ? websiteCtx.getApiEndpoint(fullPath)
        : `/api/preview/${fullPath}${previewWebsiteId ? `${fullPath.includes('?') ? '&' : '?'}websiteId=${previewWebsiteId}` : ''}`;

      fetchTenantPublicApiCached(apiUrl)
        .then((payload) => {
          if (!alive) return;
          const items = extractList(payload);
          tplWrap.innerHTML = '';
          if (items.length === 0) {
            const emptyDiv = document.createElement('div');
            emptyDiv.className = 'text-xs text-fg-muted p-6 text-center rounded-xl border border-border bg-surface';
            emptyDiv.textContent = emptyText;
            tplWrap.appendChild(emptyDiv);
            return;
          }
          for (const rec of items) {
            const cardEl = templateClone.cloneNode(true) as HTMLElement;
            hydrateTemplateNode(cardEl, rec, payload, effectiveParams, websiteCtx.tenantUrl);
            tplWrap.appendChild(cardEl);
          }
        })
        .catch(() => {
          // Leave fallback empty cleanly
        });
    }

    // Standalone dynamic bound containers
    const boundContainers = Array.from(
      root.querySelectorAll<HTMLElement>('[data-gjs-api-endpoint]:not([data-gjs-dynamic-list="true"])')
    );
    for (const el of boundContainers) {
      const rawEp = el.getAttribute('data-gjs-api-endpoint') || '';
      if (!isAllowedPublicEndpoint(rawEp)) continue;
      const interpolated = rawEp.replace(/\[([^\]]+)\]/g, (_m, k) => encodeURIComponent(effectiveParams?.[k] || ''));
      const apiUrl = typeof websiteCtx.getApiEndpoint === 'function'
        ? websiteCtx.getApiEndpoint(interpolated)
        : `/api/preview/${interpolated}${previewWebsiteId ? `${interpolated.includes('?') ? '&' : '?'}websiteId=${previewWebsiteId}` : ''}`;
      fetchTenantPublicApiCached(apiUrl)
        .then((payload) => {
          if (!alive) return;
          const record = payload?.data && !Array.isArray(payload.data)
            ? payload.data
            : Array.isArray(payload?.data)
              ? payload.data[0]
              : payload;
          hydrateTemplateNode(el, record || null, payload, effectiveParams, websiteCtx.tenantUrl);
        })
        .catch(() => {});
    }

    // Event delegation for dropdowns, sidebar toggles, and drawer links
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const ddBtn = target.closest('[data-gjs-dropdown-toggle="true"]');
      if (ddBtn) {
        e.preventDefault();
        const wrap = ddBtn.closest('[data-gjs-nav-dropdown="true"]');
        const menu = wrap?.querySelector('[data-gjs-dropdown-menu="true"]');
        if (menu) menu.classList.toggle('hidden');
        return;
      }

      if (target.closest('[data-gjs-sidebar-toggle="true"]')) {
        e.preventDefault();
        if (typeof websiteCtx.setSidebar === 'function') websiteCtx.setSidebar(true);
        return;
      }

      if (target.closest('[data-gjs-sidebar-close="true"]')) {
        e.preventDefault();
        if (typeof onCloseDrawer === 'function') onCloseDrawer();
        return;
      }

      if (onCloseDrawer && target.closest('a[href]')) {
        onCloseDrawer();
      }
    };

    root.addEventListener('click', onClick);
    return () => {
      alive = false;
      root.removeEventListener('click', onClick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeHtml, websiteCtx?.website?.id, JSON.stringify(effectiveParams)]);

  return (
    <div className={`${GJS_SCOPE_CLASS} w-full ${className}`.trim()}>
      {scopedCss ? <style data-gjs-scoped-css="true">{scopedCss}</style> : null}
      <div
        ref={containerRef}
        className="w-full"
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
    </div>
  );
}
