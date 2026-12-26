import React from 'react';
import { CraftBreakpoint, ResponsiveStyleMap } from './types';

export const EMPTY_RESPONSIVE_STYLES: ResponsiveStyleMap = {
  base: {},
  tablet: {},
  mobile: {},
};

const ALLOWED_STYLE_PROPS = new Set<string>([
  'display',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'zIndex',
  'width',
  'minWidth',
  'maxWidth',
  'height',
  'minHeight',
  'maxHeight',
  'padding',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'flexDirection',
  'flexWrap',
  'justifyContent',
  'alignItems',
  'alignSelf',
  'flexGrow',
  'flexShrink',
  'flexBasis',
  'order',
  'gap',
  'rowGap',
  'columnGap',
  'gridTemplateColumns',
  'gridTemplateRows',
  'gridColumn',
  'gridRow',
  'overflow',
  'overflowX',
  'overflowY',
  'textAlign',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'color',
  'backgroundColor',
  'borderRadius',
  'borderWidth',
  'borderStyle',
  'borderColor',
  'boxShadow',
  'opacity',
  'transform',
  'objectFit',
  'aspectRatio',
]);

const PX_UNIT_PROPS = new Set<string>([
  'top',
  'right',
  'bottom',
  'left',
  'width',
  'minWidth',
  'maxWidth',
  'height',
  'minHeight',
  'maxHeight',
  'padding',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'gap',
  'rowGap',
  'columnGap',
  'fontSize',
  'letterSpacing',
  'borderRadius',
  'borderWidth',
]);

export function normalizeResponsiveStyles(raw: any): ResponsiveStyleMap {
  if (!raw || typeof raw !== 'object') {
    return { base: {}, tablet: {}, mobile: {} };
  }
  const cleanBucket = (bucket: any): Record<string, string | number> => {
    if (!bucket || typeof bucket !== 'object') return {};
    const out: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(bucket)) {
      if (!ALLOWED_STYLE_PROPS.has(k)) continue;
      if (v === undefined || v === null || v === '') continue;
      if (typeof v === 'number' && Number.isFinite(v)) {
        out[k] = v;
      } else if (typeof v === 'string') {
        const clean = sanitizeCssDeclValue(v);
        if (clean) out[k] = clean;
      }
    }
    return out;
  };
  return {
    base: cleanBucket(raw.base),
    tablet: cleanBucket(raw.tablet),
    mobile: cleanBucket(raw.mobile),
  };
}

export function sanitizeCssDeclValue(raw: string): string {
  const s = String(raw || '').trim();
  if (!s || s.length > 240) return '';
  if (/[{};<>]|@import|expression\s*\(|javascript\s*:|vbscript\s*:|url\s*\(/i.test(s)) {
    return '';
  }
  return s;
}

export function formatStyleValue(prop: string, rawVal: string | number): string {
  if (typeof rawVal === 'number') {
    if (!Number.isFinite(rawVal)) return '';
    return PX_UNIT_PROPS.has(prop) ? `${rawVal}px` : String(rawVal);
  }
  const trimmed = sanitizeCssDeclValue(rawVal);
  if (!trimmed) return '';
  if (PX_UNIT_PROPS.has(prop) && /^-?\d+(?:\.\d+)?$/.test(trimmed)) {
    return `${trimmed}px`;
  }
  return trimmed;
}

export function camelToKebab(prop: string): string {
  return prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

export function hasAnyResponsiveStyle(raw: any): boolean {
  const norm = normalizeResponsiveStyles(raw);
  return (
    Object.keys(norm.base).length > 0 ||
    Object.keys(norm.tablet).length > 0 ||
    Object.keys(norm.mobile).length > 0
  );
}

export function mergeResponsivePatch(
  prev: any,
  breakpoint: CraftBreakpoint,
  patch: Record<string, string | number | undefined | null>
): ResponsiveStyleMap {
  const current = normalizeResponsiveStyles(prev);
  const nextBucket: Record<string, string | number> = { ...current[breakpoint] };
  for (const [k, v] of Object.entries(patch)) {
    if (!ALLOWED_STYLE_PROPS.has(k)) continue;
    if (v === undefined || v === null || String(v).trim() === '') {
      delete nextBucket[k];
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      nextBucket[k] = v;
    } else {
      const clean = sanitizeCssDeclValue(String(v));
      if (clean) nextBucket[k] = clean;
      else delete nextBucket[k];
    }
  }
  return {
    ...current,
    [breakpoint]: nextBucket,
  };
}

export function getCascadedValue(
  raw: any,
  breakpoint: CraftBreakpoint,
  prop: string
): { value: string | number | undefined; source: CraftBreakpoint | null } {
  const norm = normalizeResponsiveStyles(raw);
  if (breakpoint === 'mobile') {
    if (prop in norm.mobile) return { value: norm.mobile[prop], source: 'mobile' };
    if (prop in norm.tablet) return { value: norm.tablet[prop], source: 'tablet' };
    if (prop in norm.base) return { value: norm.base[prop], source: 'base' };
    return { value: undefined, source: null };
  }
  if (breakpoint === 'tablet') {
    if (prop in norm.tablet) return { value: norm.tablet[prop], source: 'tablet' };
    if (prop in norm.base) return { value: norm.base[prop], source: 'base' };
    return { value: undefined, source: null };
  }
  if (prop in norm.base) return { value: norm.base[prop], source: 'base' };
  return { value: undefined, source: null };
}

/**
 * Computes an inline React.CSSProperties preview object for Craft.js editing mode,
 * cascading base -> tablet -> mobile for the selected studio breakpoint.
 */
export function buildEditorPreviewStyle(
  raw: any,
  activeBreakpoint: CraftBreakpoint
): React.CSSProperties | undefined {
  const norm = normalizeResponsiveStyles(raw);
  const merged: Record<string, string | number> =
    activeBreakpoint === 'mobile'
      ? { ...norm.base, ...norm.tablet, ...norm.mobile }
      : activeBreakpoint === 'tablet'
        ? { ...norm.base, ...norm.tablet }
        : { ...norm.base };

  const keys = Object.keys(merged);
  if (keys.length === 0) return undefined;

  const style: Record<string, any> = {};
  for (const prop of keys) {
    const formatted = formatStyleValue(prop, merged[prop]);
    if (!formatted) continue;
    // In the editor, render `display: none` as translucent outline instead of making the block unclickable
    if (prop === 'display' && formatted.toLowerCase() === 'none') {
      style.opacity = 0.35;
      style.outline = '1px dashed var(--primary, #1e40af)';
      continue;
    }
    style[prop] = formatted;
  }
  return style as React.CSSProperties;
}

function serializeDeclBlock(bucket: Record<string, string | number>): string {
  const decls: string[] = [];
  for (const [prop, val] of Object.entries(bucket)) {
    if (!ALLOWED_STYLE_PROPS.has(prop)) continue;
    const formatted = formatStyleValue(prop, val);
    if (!formatted) continue;
    decls.push(`${camelToKebab(prop)}:${formatted}`);
  }
  return decls.join(';');
}

function safeSelectorId(nodeId: string): string {
  return String(nodeId || '').replace(/[^a-zA-Z0-9_-]/g, '');
}

/**
 * Generates scoped responsive CSS rules for one node across base, tablet (<=1024px),
 * and mobile (<=640px) breakpoints.
 */
export function buildNodeResponsiveCss(nodeId: string, raw: any): string {
  const safeId = safeSelectorId(nodeId);
  if (!safeId) return '';
  const norm = normalizeResponsiveStyles(raw);
  const selector = `[data-craft-rid="${safeId}"]`;

  const chunks: string[] = [];
  const baseCss = serializeDeclBlock(norm.base);
  if (baseCss) chunks.push(`${selector}{${baseCss}}`);

  const tabletCss = serializeDeclBlock(norm.tablet);
  if (tabletCss) chunks.push(`@media (max-width:1024px){${selector}{${tabletCss}}}`);

  const mobileCss = serializeDeclBlock(norm.mobile);
  if (mobileCss) chunks.push(`@media (max-width:640px){${selector}{${mobileCss}}}`);

  return chunks.join('\n');
}

/**
 * Compiles one `<style>` sheet for an entire Craft.js serialized node graph so live
 * storefronts render true media-query responsive overrides with zero inline style clashes.
 */
export function buildTreeResponsiveCss(serializedInput: string | Record<string, any>): string {
  let nodes: Record<string, any> | null = null;
  if (typeof serializedInput === 'string') {
    try {
      nodes = JSON.parse(serializedInput);
    } catch {
      return '';
    }
  } else if (serializedInput && typeof serializedInput === 'object') {
    nodes = serializedInput;
  }
  if (!nodes) return '';

  const baseRules: string[] = [];
  const tabletRules: string[] = [];
  const mobileRules: string[] = [];

  for (const [nodeId, node] of Object.entries(nodes)) {
    if (!node || typeof node !== 'object') continue;
    const resp = node?.props?.responsive;
    if (!resp || typeof resp !== 'object') continue;
    const safeId = safeSelectorId(nodeId);
    if (!safeId) continue;
    const norm = normalizeResponsiveStyles(resp);
    const sel = `[data-craft-rid="${safeId}"]`;

    const b = serializeDeclBlock(norm.base);
    if (b) baseRules.push(`${sel}{${b}}`);

    const t = serializeDeclBlock(norm.tablet);
    if (t) tabletRules.push(`${sel}{${t}}`);

    const m = serializeDeclBlock(norm.mobile);
    if (m) mobileRules.push(`${sel}{${m}}`);
  }

  const out: string[] = [...baseRules];
  if (tabletRules.length > 0) out.push(`@media (max-width:1024px){${tabletRules.join('')}}`);
  if (mobileRules.length > 0) out.push(`@media (max-width:640px){${mobileRules.join('')}}`);
  return out.join('\n');
}
