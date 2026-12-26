import { sanitizeSafeUrl } from 'src/lib/themes/validation';

/**
 * Strict allowlist-based HTML sanitizer (zero regex tag-stripping bypasses).
 * Uses a character-by-character tokenizer that:
 *  - strips HTML comments completely,
 *  - drops subtrees for executable/embedded tags (`script`, `style`, `iframe`, `svg`, `math`, etc.),
 *  - emits ONLY tags & attributes on explicit allowlists,
 *  - entity-decodes URLs before validating with `sanitizeSafeUrl()`,
 *  - sanitizes inline `style` declarations strictly per property/value,
 *  - re-serializes every emitted attribute double-quoted and HTML-escaped,
 *  - escapes stray `<` / `>` in text nodes and closes any dangling open tags.
 */

const DROP_SUBTREE_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'applet',
  'svg',
  'math',
  'noscript',
  'template',
  'form',
  'textarea',
  'select',
  'meta',
  'link',
  'base',
  'head',
  'title',
]);

const ALLOWED_TAGS = new Set([
  'div',
  'span',
  'section',
  'article',
  'header',
  'footer',
  'nav',
  'main',
  'aside',
  'figure',
  'figcaption',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'br',
  'hr',
  'ul',
  'ol',
  'li',
  'dl',
  'dt',
  'dd',
  'blockquote',
  'pre',
  'code',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'del',
  'ins',
  'small',
  'sub',
  'sup',
  'mark',
  'time',
  'abbr',
  'cite',
  'q',
  'address',
  'a',
  'img',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
  'caption',
  'colgroup',
  'col',
  'details',
  'summary',
  'button',
]);

const VOID_TAGS = new Set(['br', 'hr', 'img', 'col']);

const GLOBAL_ALLOWED_ATTRS = new Set([
  'class',
  'id',
  'title',
  'dir',
  'lang',
  'role',
  'tabindex',
  'style',
]);

const TAG_ALLOWED_ATTRS: Record<string, Set<string>> = {
  a: new Set(['href', 'target', 'rel', 'download']),
  img: new Set(['src', 'alt', 'width', 'height', 'loading', 'decoding']),
  time: new Set(['datetime']),
  th: new Set(['colspan', 'rowspan', 'scope', 'align', 'valign']),
  td: new Set(['colspan', 'rowspan', 'scope', 'align', 'valign']),
  col: new Set(['span']),
  colgroup: new Set(['span']),
  ol: new Set(['start', 'type', 'reversed']),
  details: new Set(['open']),
  button: new Set(['type', 'disabled']),
  blockquote: new Set(['cite']),
  q: new Set(['cite']),
};

const SAFE_INLINE_STYLE_PROPS = new Set([
  'color',
  'background',
  'background-color',
  'background-image',
  'background-size',
  'background-position',
  'background-repeat',
  'display',
  'position',
  'top',
  'right',
  'bottom',
  'left',
  'z-index',
  'width',
  'min-width',
  'max-width',
  'height',
  'min-height',
  'max-height',
  'margin',
  'margin-top',
  'margin-right',
  'margin-bottom',
  'margin-left',
  'padding',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'border',
  'border-top',
  'border-right',
  'border-bottom',
  'border-left',
  'border-width',
  'border-style',
  'border-color',
  'border-radius',
  'box-shadow',
  'opacity',
  'overflow',
  'overflow-x',
  'overflow-y',
  'flex',
  'flex-direction',
  'flex-wrap',
  'flex-grow',
  'flex-shrink',
  'flex-basis',
  'justify-content',
  'align-items',
  'align-self',
  'gap',
  'row-gap',
  'column-gap',
  'grid',
  'grid-template-columns',
  'grid-template-rows',
  'grid-column',
  'grid-row',
  'font',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'line-height',
  'letter-spacing',
  'text-align',
  'text-decoration',
  'text-transform',
  'vertical-align',
  'white-space',
  'word-break',
  'object-fit',
  'aspect-ratio',
  'transform',
  'list-style',
  'list-style-type',
  'cursor',
]);

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  colon: ':',
  tab: '\t',
  newline: '\n',
  nbsp: ' ',
};

function decodeHtmlEntities(raw: string): string {
  return raw.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);?/g, (full, ent: string) => {
    if (ent.startsWith('#x') || ent.startsWith('#X')) {
      const code = Number.parseInt(ent.slice(2), 16);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    }
    if (ent.startsWith('#')) {
      const code = Number.parseInt(ent.slice(1), 10);
      return Number.isFinite(code) && code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    }
    const named = NAMED_ENTITIES[ent.toLowerCase()];
    return named !== undefined ? named : full;
  });
}

function escapeAttrValue(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeTextSegment(raw: string): string {
  // Preserve legitimate HTML entities while escaping stray `<` / `>` / raw `&`
  return raw
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function sanitizeInlineStyle(rawStyle: string): string {
  const decoded = decodeHtmlEntities(rawStyle);
  const parts = decoded.split(';');
  const safeDecls: string[] = [];

  for (const decl of parts) {
    const colonIdx = decl.indexOf(':');
    if (colonIdx <= 0) continue;
    const prop = decl.slice(0, colonIdx).trim().toLowerCase();
    const val = decl.slice(colonIdx + 1).trim();
    if (!prop || !val || val.length > 300) continue;

    const isSafeCustomProp = /^--[a-z0-9-]+$/.test(prop);
    if (!isSafeCustomProp && !SAFE_INLINE_STYLE_PROPS.has(prop)) continue;
    if (/[{}<>]|@import|expression\s*\(|javascript\s*:|vbscript\s*:|behavior\s*:|-moz-binding|data\s*:\s*text\/html/i.test(val)) {
      continue;
    }
    if (/url\s*\(/i.test(val)) {
      const urlMatches = Array.from(val.matchAll(/url\s*\(\s*(['"]?)([^'")]+)\1\s*\)/gi));
      if (urlMatches.length === 0) continue;
      let allSafe = true;
      for (const m of urlMatches) {
        const target = String(m[2] || '').trim();
        if (!/^(https?:\/\/|\/(?!\/))/i.test(target)) {
          allSafe = false;
          break;
        }
      }
      if (!allSafe) continue;
    }
    safeDecls.push(`${prop}: ${val}`);
  }

  return safeDecls.join('; ');
}

function isAsciiAlpha(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

function isAttrNameChar(ch: string): boolean {
  return /[a-zA-Z0-9_:\-]/.test(ch);
}

function isWhitespace(ch: string): boolean {
  return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f';
}

interface ParsedAttr {
  name: string;
  value: string;
  hasValue: boolean;
}

function parseAttributes(rawAttrs: string): ParsedAttr[] {
  const attrs: ParsedAttr[] = [];
  let i = 0;
  const len = rawAttrs.length;

  while (i < len) {
    while (i < len && (isWhitespace(rawAttrs[i]) || rawAttrs[i] === '/')) i++;
    if (i >= len) break;

    const nameStart = i;
    while (i < len && isAttrNameChar(rawAttrs[i])) i++;
    if (i === nameStart) {
      i++;
      continue;
    }
    const name = rawAttrs.slice(nameStart, i).toLowerCase();

    while (i < len && isWhitespace(rawAttrs[i])) i++;
    if (i >= len || rawAttrs[i] !== '=') {
      attrs.push({ name, value: '', hasValue: false });
      continue;
    }
    i++; // skip '='
    while (i < len && isWhitespace(rawAttrs[i])) i++;

    let value = '';
    if (i < len && (rawAttrs[i] === '"' || rawAttrs[i] === "'")) {
      const quote = rawAttrs[i];
      i++;
      const valStart = i;
      while (i < len && rawAttrs[i] !== quote) i++;
      value = rawAttrs.slice(valStart, i);
      if (i < len && rawAttrs[i] === quote) i++;
    } else {
      const valStart = i;
      while (i < len && !isWhitespace(rawAttrs[i]) && rawAttrs[i] !== '>') i++;
      value = rawAttrs.slice(valStart, i);
    }
    attrs.push({ name, value, hasValue: true });
  }

  return attrs;
}

function sanitizeAttribute(tag: string, attr: ParsedAttr): string | null {
  const name = attr.name;
  // Always reject event handlers and dangerous attributes
  if (name.startsWith('on') || name === 'srcdoc' || name === 'formaction' || name === 'xlink:href' || name === 'srcset') {
    return null;
  }

  const isAriaOrData =
    (name.startsWith('aria-') && /^aria-[a-z0-9-]+$/.test(name)) ||
    (name.startsWith('data-') && /^data-[a-z0-9-]+$/.test(name) && !name.startsWith('data-on'));

  const tagSet = TAG_ALLOWED_ATTRS[tag];
  if (!GLOBAL_ALLOWED_ATTRS.has(name) && !(tagSet && tagSet.has(name)) && !isAriaOrData) {
    return null;
  }

  if (name === 'style') {
    const cleanStyle = sanitizeInlineStyle(attr.value);
    return cleanStyle ? `style="${escapeAttrValue(cleanStyle)}"` : null;
  }

  if (name === 'href' || name === 'src' || name === 'cite') {
    const decodedUrl = decodeHtmlEntities(attr.value).trim();
    const allowDataImage = tag === 'img' && name === 'src';
    const fallback = tag === 'img' && name === 'src' ? '' : '#';
    const safeUrl = sanitizeSafeUrl(decodedUrl, fallback, { allowDataImage });
    if (!safeUrl && allowDataImage) return null;
    return `${name}="${escapeAttrValue(safeUrl)}"`;
  }

  if (name === 'target') {
    const t = attr.value.trim().toLowerCase();
    return t === '_blank' || t === '_self' ? `target="${t}"` : null;
  }

  if (tag === 'button' && name === 'type') {
    return 'type="button"';
  }

  if (!attr.hasValue) {
    return name;
  }

  const decodedVal = decodeHtmlEntities(attr.value);
  return `${name}="${escapeAttrValue(decodedVal)}"`;
}

function findTagEnd(html: string, startIdx: number): number {
  let quote: string | null = null;
  for (let i = startIdx; i < html.length; i++) {
    const ch = html[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i;
    }
  }
  return -1;
}

/**
 * Sanitizes HTML using a strict allowlist tokenizer before rendering via `dangerouslySetInnerHTML`.
 */
export function sanitizeHtml(input: unknown): string {
  const raw = typeof input === 'string' ? input : String(input || '');
  if (!raw) return '';

  let out = '';
  const openStack: string[] = [];
  let dropTag: string | null = null;
  let dropDepth = 0;

  let i = 0;
  const len = raw.length;

  while (i < len) {
    const lt = raw.indexOf('<', i);
    if (lt === -1) {
      if (!dropTag) {
        out += sanitizeTextSegment(raw.slice(i));
      }
      break;
    }

    if (lt > i && !dropTag) {
      out += sanitizeTextSegment(raw.slice(i, lt));
    }

    // Strip HTML comments completely
    if (raw.startsWith('<!--', lt)) {
      const commentEnd = raw.indexOf('-->', lt + 4);
      i = commentEnd === -1 ? len : commentEnd + 3;
      continue;
    }

    // Strip doctype / processing instructions / declarations
    if (raw.startsWith('<!', lt) || raw.startsWith('<?', lt)) {
      const declEnd = raw.indexOf('>', lt + 2);
      i = declEnd === -1 ? len : declEnd + 1;
      continue;
    }

    const nextCh = raw[lt + 1] || '';
    const isClosing = nextCh === '/';
    const nameStart = isClosing ? lt + 2 : lt + 1;

    if (!raw[nameStart] || !isAsciiAlpha(raw[nameStart])) {
      if (!dropTag) out += '&lt;';
      i = lt + 1;
      continue;
    }

    const tagEnd = findTagEnd(raw, nameStart);
    if (tagEnd === -1) {
      // Unclosed tag at EOF — escape/drop safely instead of emitting raw markup
      i = len;
      continue;
    }

    let nameEnd = nameStart;
    while (nameEnd < tagEnd && /[a-zA-Z0-9-]/.test(raw[nameEnd])) nameEnd++;
    const tagName = raw.slice(nameStart, nameEnd).toLowerCase();
    const rawInside = raw.slice(nameEnd, tagEnd);
    const isSelfClosing = !isClosing && rawInside.trimEnd().endsWith('/');

    i = tagEnd + 1;

    // Handle dropped dangerous subtrees
    if (dropTag) {
      if (tagName === dropTag) {
        if (isClosing) {
          dropDepth -= 1;
          if (dropDepth <= 0) {
            dropTag = null;
            dropDepth = 0;
          }
        } else if (!isSelfClosing) {
          dropDepth += 1;
        }
      }
      continue;
    }

    if (DROP_SUBTREE_TAGS.has(tagName)) {
      if (!isClosing && !isSelfClosing) {
        dropTag = tagName;
        dropDepth = 1;
      }
      continue;
    }

    if (!ALLOWED_TAGS.has(tagName)) {
      // Omit non-allowlisted tag token while keeping safe inner text
      continue;
    }

    if (isClosing) {
      if (VOID_TAGS.has(tagName)) continue;
      const stackIdx = openStack.lastIndexOf(tagName);
      if (stackIdx === -1) continue;
      while (openStack.length > stackIdx) {
        const popped = openStack.pop()!;
        out += `</${popped}>`;
      }
      continue;
    }

    const parsedAttrs = parseAttributes(rawInside);
    const safeAttrs: string[] = [];
    const emittedNames = new Set<string>();
    let hasBlankTarget = false;
    let hasRel = false;

    for (const attr of parsedAttrs) {
      if (emittedNames.has(attr.name)) continue;
      const serialized = sanitizeAttribute(tagName, attr);
      if (!serialized) continue;
      emittedNames.add(attr.name);
      safeAttrs.push(serialized);
      if (tagName === 'a' && attr.name === 'target' && serialized === 'target="_blank"') {
        hasBlankTarget = true;
      }
      if (tagName === 'a' && attr.name === 'rel') {
        hasRel = true;
      }
    }

    if (tagName === 'a' && hasBlankTarget) {
      if (!hasRel) {
        safeAttrs.push('rel="noopener noreferrer"');
      } else {
        const relIdx = safeAttrs.findIndex((a) => a.startsWith('rel='));
        if (relIdx >= 0) {
          safeAttrs[relIdx] = 'rel="noopener noreferrer"';
        }
      }
    }

    const attrStr = safeAttrs.length > 0 ? ` ${safeAttrs.join(' ')}` : '';
    if (VOID_TAGS.has(tagName)) {
      out += `<${tagName}${attrStr} />`;
    } else {
      out += `<${tagName}${attrStr}>`;
      openStack.push(tagName);
    }
  }

  // Close any dangling open tags cleanly so rendered templates cannot break outer layout
  while (openStack.length > 0) {
    out += `</${openStack.pop()!}>`;
  }

  return out;
}
