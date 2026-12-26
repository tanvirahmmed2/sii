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
  'flex',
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
  'fontFamily',
  'textAlign',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'color',
  'textTransform',
  'textDecoration',
  'backgroundColor',
  'backgroundImage',
  'backgroundSize',
  'backgroundPosition',
  'backgroundRepeat',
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

/**
 * Properties placed on the Craft.js wrapper node (`[data-craft-id="<id>"]`)
 * so positioning, layering, outer margins, sizing, and visibility work relative
 * to the parent container.
 */
const WRAPPER_PROPS = new Set<string>([
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'zIndex',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'alignSelf',
  'flex',
  'flexGrow',
  'flexShrink',
  'flexBasis',
  'order',
  'gridColumn',
  'gridRow',
  'width',
  'minWidth',
  'maxWidth',
  'height',
  'minHeight',
  'maxHeight',
  'overflow',
  'overflowX',
  'overflowY',
  'transform',
  'opacity',
]);

/**
 * Properties propagated directly onto the rendered inner component element
 * (`[data-craft-id="<id>"] > :not([data-craft-badge])`) so user overrides ALWAYS
 * beat Tailwind utility classes (`flex-col`, `grid-cols-3`, `bg-surface`, `text-fg`, `p-5`, etc.).
 */
const INNER_PROPS = new Set<string>([
  'display',
  'flexDirection',
  'flexWrap',
  'justifyContent',
  'alignItems',
  'gap',
  'rowGap',
  'columnGap',
  'gridTemplateColumns',
  'gridTemplateRows',
  'padding',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'fontFamily',
  'textAlign',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'color',
  'textTransform',
  'textDecoration',
  'backgroundColor',
  'backgroundImage',
  'backgroundSize',
  'backgroundPosition',
  'backgroundRepeat',
  'borderRadius',
  'borderWidth',
  'borderStyle',
  'borderColor',
  'boxShadow',
  'objectFit',
  'aspectRatio',
  'width',
  'minWidth',
  'maxWidth',
  'height',
  'minHeight',
  'maxHeight',
  'overflow',
  'overflowX',
  'overflowY',
]);

/**
 * Sanitizes `backgroundImage` strictly allowing CSS gradients and safe `url(...)`
 * referencing `https://`, `http://`, or relative `/...` paths only.
 */
export function sanitizeBackgroundImageValue(raw: string): string {
  const s = String(raw || '').trim();
  if (!s || s.length > 500) return '';
  if (/[{};<>]|@import|expression\s*\(|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html/i.test(s)) {
    return '';
  }
  const hasUrl = /url\s*\(/i.test(s);
  if (hasUrl) {
    const urls = Array.from(s.matchAll(/url\s*\(\s*(['"]?)([^'")]+)\1\s*\)/gi));
    if (urls.length === 0) return '';
    for (const m of urls) {
      const target = String(m[2] || '').trim();
      if (!/^(https?:\/\/|\/(?!\/))/i.test(target)) return '';
    }
    return s;
  }
  if (/^(none|(repeating-)?(linear|radial|conic)-gradient\s*\()/i.test(s)) {
    return s;
  }
  return '';
}

export function sanitizeCssDeclValue(raw: string, prop?: string): string {
  if (prop === 'backgroundImage') return sanitizeBackgroundImageValue(raw);
  const s = String(raw || '').trim();
  if (!s || s.length > 240) return '';
  if (/[{};<>]|@import|expression\s*\(|javascript\s*:|vbscript\s*:|url\s*\(/i.test(s)) {
    return '';
  }
  return s;
}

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
        const clean = sanitizeCssDeclValue(v, k);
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

export function formatStyleValue(prop: string, rawVal: string | number): string {
  if (typeof rawVal === 'number') {
    if (!Number.isFinite(rawVal)) return '';
    return PX_UNIT_PROPS.has(prop) ? `${rawVal}px` : String(rawVal);
  }
  const trimmed = sanitizeCssDeclValue(rawVal, prop);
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
      const clean = sanitizeCssDeclValue(String(v), k);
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
 * Helper to serialize one breakpoint bucket into separate wrapper rules & inner rules,
 * using `!important` so user overrides ALWAYS win against Tailwind utility classes.
 */
function buildRulesForBucket(
  nodeId: string,
  bucket: Record<string, string | number>,
  isEditorMode: boolean
): string[] {
  const safeId = safeSelectorId(nodeId);
  if (!safeId) return [];

  const wrapperDecls: string[] = [];
  const innerDecls: string[] = [];
  const wrapSel = `[data-craft-id="${safeId}"]`;
  const innerSel = `[data-craft-id="${safeId}"] > :not([data-craft-badge])`;

  for (const [prop, rawVal] of Object.entries(bucket)) {
    if (!ALLOWED_STYLE_PROPS.has(prop)) continue;
    const formatted = formatStyleValue(prop, rawVal);
    if (!formatted) continue;
    const kebab = camelToKebab(prop);

    if (prop === 'display') {
      if (formatted.toLowerCase() === 'none') {
        if (isEditorMode) {
          // Keep hidden elements clickable in editor with translucent dashed outline
          wrapperDecls.push('opacity:0.32!important', 'outline:1px dashed var(--primary,#1e40af)!important');
        } else {
          wrapperDecls.push('display:none!important');
        }
      } else {
        // Explicit display override (flex, grid, block, etc.) goes to the inner box
        wrapperDecls.push(formatted === 'inline-block' || formatted === 'inline-flex' ? `display:${formatted}!important` : 'display:block!important');
        innerDecls.push(`display:${formatted}!important`);
      }
      continue;
    }

    if (WRAPPER_PROPS.has(prop)) {
      wrapperDecls.push(`${kebab}:${formatted}!important`);
    }
    if (INNER_PROPS.has(prop)) {
      innerDecls.push(`${kebab}:${formatted}!important`);
    }
  }

  const rules: string[] = [];
  if (wrapperDecls.length > 0) rules.push(`${wrapSel}{${wrapperDecls.join(';')}}`);
  if (innerDecls.length > 0) rules.push(`${innerSel}{${innerDecls.join(';')}}`);
  return rules;
}

/**
 * Legacy helper kept for editor inspection; live rendering uses `<style data-craft-responsive="true">`
 * so inner Tailwind utility classes are overridden cleanly with `!important` and zero inline/media conflicts.
 */
export function buildEditorPreviewStyle(
  _raw: any,
  _activeBreakpoint: CraftBreakpoint
): React.CSSProperties | undefined {
  return undefined;
}

function safeSelectorId(nodeId: string): string {
  return String(nodeId || '').replace(/[^a-zA-Z0-9_-]/g, '');
}

/**
 * Generates scoped responsive CSS rules for one node across base, tablet (<=1024px),
 * and mobile (<=640px) breakpoints.
 */
export function buildNodeResponsiveCss(nodeId: string, raw: any): string {
  const norm = normalizeResponsiveStyles(raw);
  const chunks: string[] = [];
  chunks.push(...buildRulesForBucket(nodeId, norm.base, false));
  const tabletRules = buildRulesForBucket(nodeId, norm.tablet, false);
  if (tabletRules.length > 0) chunks.push(`@media (max-width:1024px){${tabletRules.join('')}}`);
  const mobileRules = buildRulesForBucket(nodeId, norm.mobile, false);
  if (mobileRules.length > 0) chunks.push(`@media (max-width:640px){${mobileRules.join('')}}`);
  return chunks.join('\n');
}

/**
 * Compiles one `<style data-craft-responsive="true">` sheet for an entire Craft.js serialized
 * node graph so live storefronts render true media-query overrides with zero inline style clashes.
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
    const norm = normalizeResponsiveStyles(resp);

    baseRules.push(...buildRulesForBucket(nodeId, norm.base, false));
    tabletRules.push(...buildRulesForBucket(nodeId, norm.tablet, false));
    mobileRules.push(...buildRulesForBucket(nodeId, norm.mobile, false));
  }

  const out: string[] = [...baseRules];
  if (tabletRules.length > 0) out.push(`@media (max-width:1024px){${tabletRules.join('')}}`);
  if (mobileRules.length > 0) out.push(`@media (max-width:640px){${mobileRules.join('')}}`);
  return out.join('\n');
}

/**
 * Compiles live cascaded CSS for the Craft.js editor canvas matching the currently selected
 * studio breakpoint (`base` | `tablet` | `mobile`), so switching Desktop / Tablet / Mobile
 * immediately previews overrides without resizing the browser window.
 */
export function buildEditorCascadedCss(
  editorNodes: Record<string, any>,
  activeBreakpoint: CraftBreakpoint
): string {
  if (!editorNodes || typeof editorNodes !== 'object') return '';
  const allRules: string[] = [];

  for (const [nodeId, node] of Object.entries(editorNodes)) {
    if (!node || typeof node !== 'object') continue;
    const resp = node?.data?.props?.responsive ?? node?.props?.responsive;
    if (!resp || typeof resp !== 'object') continue;
    const norm = normalizeResponsiveStyles(resp);

    const cascaded: Record<string, string | number> =
      activeBreakpoint === 'mobile'
        ? { ...norm.base, ...norm.tablet, ...norm.mobile }
        : activeBreakpoint === 'tablet'
          ? { ...norm.base, ...norm.tablet }
          : { ...norm.base };

    allRules.push(...buildRulesForBucket(nodeId, cascaded, true));
  }

  return allRules.join('\n');
}
