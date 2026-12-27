import { ResponsiveStyleMap } from './types';

export const ALLOWED_STYLE_PROPS = new Set<string>([
  'display', 'position', 'top', 'right', 'bottom', 'left', 'zIndex',
  'width', 'minWidth', 'maxWidth', 'height', 'minHeight', 'maxHeight',
  'padding', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'margin', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft',
  'flexDirection', 'flexWrap', 'justifyContent', 'alignItems', 'alignSelf',
  'flex', 'flexGrow', 'flexShrink', 'flexBasis', 'order', 'gap', 'rowGap', 'columnGap',
  'gridTemplateColumns', 'gridTemplateRows', 'gridColumn', 'gridRow',
  'overflow', 'overflowX', 'overflowY', 'fontFamily', 'textAlign', 'fontSize',
  'fontWeight', 'lineHeight', 'letterSpacing', 'color', 'textTransform', 'textDecoration',
  'backgroundColor', 'backgroundImage', 'backgroundSize', 'backgroundPosition', 'backgroundRepeat',
  'borderRadius', 'borderWidth', 'borderStyle', 'borderColor', 'boxShadow',
  'opacity', 'transform', 'objectFit', 'aspectRatio',
]);

const PX_UNIT_PROPS = new Set<string>([
  'top', 'right', 'bottom', 'left', 'width', 'minWidth', 'maxWidth', 'height', 'minHeight', 'maxHeight',
  'padding', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'margin', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft',
  'gap', 'rowGap', 'columnGap', 'fontSize', 'letterSpacing', 'borderRadius', 'borderWidth',
]);

export function sanitizeBackgroundImageValue(raw: string): string {
  const s = String(raw || '').trim();
  if (!s || s.length > 500) return '';
  if (/[{};<>]|@import|expression\s*\(|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html/i.test(s)) return '';
  if (/url\s*\(/i.test(s)) {
    const urls = Array.from(s.matchAll(/url\s*\(\s*(['"]?)([^'")]+)\1\s*\)/gi));
    if (urls.length === 0) return '';
    for (const m of urls) {
      if (!/^(https?:\/\/|\/(?!\/))/i.test(String(m[2] || '').trim())) return '';
    }
    return s;
  }
  return /^(none|(repeating-)?(linear|radial|conic)-gradient\s*\()/i.test(s) ? s : '';
}

export function sanitizeCssDeclValue(raw: string, prop?: string): string {
  if (prop === 'backgroundImage') return sanitizeBackgroundImageValue(raw);
  const s = String(raw || '').trim();
  if (!s || s.length > 240) return '';
  if (/[{};<>]|@import|expression\s*\(|javascript\s*:|vbscript\s*:|url\s*\(/i.test(s)) return '';
  return s;
}

export function normalizeResponsiveStyles(raw: any): ResponsiveStyleMap {
  if (!raw || typeof raw !== 'object') return { base: {}, tablet: {}, mobile: {} };
  const cleanBucket = (bucket: any): Record<string, string | number> => {
    if (!bucket || typeof bucket !== 'object') return {};
    const out: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(bucket)) {
      if (!ALLOWED_STYLE_PROPS.has(k) || v === undefined || v === null || v === '') continue;
      if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
      else if (typeof v === 'string') {
        const clean = sanitizeCssDeclValue(v, k);
        if (clean) out[k] = clean;
      }
    }
    return out;
  };
  return { base: cleanBucket(raw.base), tablet: cleanBucket(raw.tablet), mobile: cleanBucket(raw.mobile) };
}

export function formatStyleValue(prop: string, rawVal: string | number): string {
  if (typeof rawVal === 'number') {
    return Number.isFinite(rawVal) ? (PX_UNIT_PROPS.has(prop) ? `${rawVal}px` : String(rawVal)) : '';
  }
  const trimmed = sanitizeCssDeclValue(rawVal, prop);
  if (!trimmed) return '';
  return PX_UNIT_PROPS.has(prop) && /^-?\d+(?:\.\d+)?$/.test(trimmed) ? `${trimmed}px` : trimmed;
}

export function camelToKebab(prop: string): string {
  return prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

export function responsiveBucketToCssDecls(bucket: Record<string, string | number>): string {
  const decls: string[] = [];
  for (const [k, v] of Object.entries(bucket)) {
    const formatted = formatStyleValue(k, v);
    if (formatted) decls.push(`${camelToKebab(k)}:${formatted}`);
  }
  return decls.join(';');
}

export function buildResponsiveCssForNodeId(nodeId: string, raw: any): string {
  const safeId = String(nodeId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId || !raw || typeof raw !== 'object') return '';
  const norm = normalizeResponsiveStyles(raw);
  const out: string[] = [];
  const baseDecls = responsiveBucketToCssDecls(norm.base);
  const tabletDecls = responsiveBucketToCssDecls(norm.tablet);
  const mobileDecls = responsiveBucketToCssDecls(norm.mobile);
  if (baseDecls) out.push(`#${safeId}{${baseDecls}}`);
  if (tabletDecls) out.push(`@media (max-width:1024px){#${safeId}{${tabletDecls}}}`);
  if (mobileDecls) out.push(`@media (max-width:640px){#${safeId}{${mobileDecls}}}`);
  return out.join('\n');
}
