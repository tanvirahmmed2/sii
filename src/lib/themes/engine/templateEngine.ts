import { sanitizeHtml } from 'src/lib/security/sanitizeHtml';
import { sanitizeCustomCss, sanitizeSafeUrl } from '../validation';
import { ThemeFileRecord } from './types';

export const MODULAR_CSS_SCOPE = '.cricen-theme-modular-page';
const MAX_INCLUDE_DEPTH = 6;
const SAFE_RAW_TOKEN = '__CRICEN_RAW_HTML__';
const FORBIDDEN_PATH_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function escapeHtml(raw: unknown): string {
    if (raw === null || raw === undefined) return '';
    return String(raw)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function getPathValue(scope: Record<string, any>, expr: string): any {
    const clean = String(expr || '').trim();
    if (!clean) return undefined;

    if (clean === 'true') return true;
    if (clean === 'false') return false;
    if (clean === 'null') return null;
    if (/^-?\d+(?:\.\d+)?$/.test(clean)) return Number(clean);
    if (
        (clean.startsWith("'") && clean.endsWith("'")) ||
        (clean.startsWith('"') && clean.endsWith('"'))
    ) {
        return clean.slice(1, -1);
    }

    const parts = clean.split('.').filter(Boolean);
    let cursor: any = scope;
    for (const part of parts) {
        if (FORBIDDEN_PATH_KEYS.has(part)) return undefined;
        if (cursor === null || cursor === undefined) return undefined;
        if (Array.isArray(cursor) && /^\d+$/.test(part)) {
            cursor = cursor[Number(part)];
        } else if (typeof cursor === 'object' && Object.prototype.hasOwnProperty.call(cursor, part)) {
            cursor = cursor[part];
        } else {
            return undefined;
        }
    }
    return cursor;
}

function applyFilter(value: any, rawFilter: string): any {
    const colonIdx = rawFilter.indexOf(':');
    const name = (colonIdx >= 0 ? rawFilter.slice(0, colonIdx) : rawFilter).trim().toLowerCase();
    let arg = colonIdx >= 0 ? rawFilter.slice(colonIdx + 1).trim() : '';
    if (
        (arg.startsWith("'") && arg.endsWith("'")) ||
        (arg.startsWith('"') && arg.endsWith('"'))
    ) {
        arg = arg.slice(1, -1);
    }

    switch (name) {
        case 'default':
            return value === null || value === undefined || value === '' ? arg : value;
        case 'escape':
            return escapeHtml(value);
        case 'upper':
            return String(value ?? '').toUpperCase();
        case 'lower':
            return String(value ?? '').toLowerCase();
        case 'trim':
            return String(value ?? '').trim();
        case 'strip_tags':
            return String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        case 'url_encode':
            return encodeURIComponent(String(value ?? ''));
        case 'safe_url':
            return sanitizeSafeUrl(String(value ?? ''), arg || '#');
        case 'safe_css':
            return { [SAFE_RAW_TOKEN]: sanitizeCustomCss(String(value ?? '')) };
        case 'truncate': {
            const len = Math.max(1, Number.parseInt(arg || '120', 10) || 120);
            const str = String(value ?? '');
            return str.length > len ? `${str.slice(0, len).trimEnd()}...` : str;
        }
        case 'date': {
            if (!value) return '';
            const d = new Date(value);
            if (Number.isNaN(d.getTime())) return String(value);
            if (arg.toLowerCase() === 'iso') return d.toISOString().slice(0, 10);
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        }
        case 'count':
        case 'length':
            if (Array.isArray(value) || typeof value === 'string') return value.length;
            return value && typeof value === 'object' ? Object.keys(value).length : 0;
        case 'json':
            return JSON.stringify(value ?? null, null, 2);
        default:
            return value;
    }
}

function evaluateExpression(rawExpr: string, scope: Record<string, any>): any {
    // Split pipeline outside quoted strings
    const parts: string[] = [];
    let current = '';
    let quote: string | null = null;
    for (let i = 0; i < rawExpr.length; i++) {
        const ch = rawExpr[i];
        if (quote) {
            current += ch;
            if (ch === quote && rawExpr[i - 1] !== '\\') quote = null;
        } else if (ch === "'" || ch === '"') {
            quote = ch;
            current += ch;
        } else if (ch === '|') {
            parts.push(current.trim());
            current = '';
        } else {
            current += ch;
        }
    }
    if (current.trim()) parts.push(current.trim());

    if (parts.length === 0) return '';
    let val = getPathValue(scope, parts[0]);
    for (let i = 1; i < parts.length; i++) {
        val = applyFilter(val, parts[i]);
    }
    return val;
}

function evaluateCondition(condExpr: string, scope: Record<string, any>): boolean {
    const clean = condExpr.trim();
    if (!clean) return false;

    const orParts = clean.split(/\s+(?:\|\||or)\s+/i);
    if (orParts.length > 1) {
        return orParts.some((p) => evaluateCondition(p, scope));
    }

    const andParts = clean.split(/\s+(?:&&|and)\s+/i);
    if (andParts.length > 1) {
        return andParts.every((p) => evaluateCondition(p, scope));
    }

    if (clean.startsWith('!')) {
        return !evaluateCondition(clean.slice(1), scope);
    }
    if (/^not\s+/i.test(clean)) {
        return !evaluateCondition(clean.replace(/^not\s+/i, ''), scope);
    }

    const cmpMatch = clean.match(/^(.+?)\s*(==|!=|>=|<=|>|<)\s*(.+)$/);
    if (cmpMatch) {
        const left = getPathValue(scope, cmpMatch[1]);
        const op = cmpMatch[2];
        const right = getPathValue(scope, cmpMatch[3]);
        switch (op) {
            case '==':
                return left === right;
            case '!=':
                return left !== right;
            case '>':
                return Number(left) > Number(right);
            case '<':
                return Number(left) < Number(right);
            case '>=':
                return Number(left) >= Number(right);
            case '<=':
                return Number(left) <= Number(right);
        }
    }

    const val = evaluateExpression(clean, scope);
    if (Array.isArray(val)) return val.length > 0;
    return Boolean(val);
}

type Token =
    | { kind: 'text'; value: string }
    | { kind: 'output'; expr: string }
    | { kind: 'tag'; tagName: string; rest: string };

function tokenizeTemplate(src: string): Token[] {
    const clean = String(src || '').replace(/\{#[\s\S]*?#\}/g, '');
    const tokens: Token[] = [];
    const re = /(\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\})/g;
    let lastIdx = 0;
    let match: RegExpExecArray | null;

    while ((match = re.exec(clean)) !== null) {
        if (match.index > lastIdx) {
            tokens.push({ kind: 'text', value: clean.slice(lastIdx, match.index) });
        }
        const raw = match[0];
        if (raw.startsWith('{{')) {
            tokens.push({ kind: 'output', expr: raw.slice(2, -2).trim() });
        } else {
            const inner = raw.slice(2, -2).trim();
            const spaceIdx = inner.search(/\s/);
            const tagName = (spaceIdx >= 0 ? inner.slice(0, spaceIdx) : inner).toLowerCase();
            const rest = spaceIdx >= 0 ? inner.slice(spaceIdx + 1).trim() : '';
            tokens.push({ kind: 'tag', tagName, rest });
        }
        lastIdx = re.lastIndex;
    }

    if (lastIdx < clean.length) {
        tokens.push({ kind: 'text', value: clean.slice(lastIdx) });
    }
    return tokens;
}

type AstNode =
    | { type: 'text'; value: string }
    | { type: 'output'; expr: string }
    | { type: 'include'; path: string; withExpr?: string }
    | { type: 'for'; itemVar: string; collectionExpr: string; body: AstNode[]; elseBody: AstNode[] }
    | { type: 'if'; branches: Array<{ cond: string | null; body: AstNode[] }> };

type TagToken = Extract<Token, { kind: 'tag' }>;

function parseTokens(tokens: Token[], stopTags: Set<string>, cursor = { i: 0 }): { nodes: AstNode[]; stoppedBy?: TagToken } {
    const nodes: AstNode[] = [];

    while (cursor.i < tokens.length) {
        const tok = tokens[cursor.i];
        if (tok.kind === 'tag' && stopTags.has(tok.tagName)) {
            return { nodes, stoppedBy: tok };
        }
        cursor.i++;

        if (tok.kind === 'text') {
            nodes.push({ type: 'text', value: tok.value });
            continue;
        }
        if (tok.kind === 'output') {
            nodes.push({ type: 'output', expr: tok.expr });
            continue;
        }

        if (tok.tagName === 'include') {
            const m = tok.rest.match(/^['"]([^'"]+)['"](?:\s+with\s+(.+))?$/);
            if (m) {
                nodes.push({ type: 'include', path: m[1].trim(), withExpr: m[2]?.trim() });
            }
            continue;
        }

        if (tok.tagName === 'for') {
            const m = tok.rest.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s+in\s+(.+)$/);
            if (!m) continue;
            const bodyRes = parseTokens(tokens, new Set(['else', 'endfor']), cursor);
            let elseBody: AstNode[] = [];
            if (bodyRes.stoppedBy?.tagName === 'else') {
                cursor.i++;
                const elseRes = parseTokens(tokens, new Set(['endfor']), cursor);
                elseBody = elseRes.nodes;
                if (elseRes.stoppedBy?.tagName === 'endfor') cursor.i++;
            } else if (bodyRes.stoppedBy?.tagName === 'endfor') {
                cursor.i++;
            }
            nodes.push({
                type: 'for',
                itemVar: m[1],
                collectionExpr: m[2].trim(),
                body: bodyRes.nodes,
                elseBody,
            });
            continue;
        }

        if (tok.tagName === 'if') {
            const branches: Array<{ cond: string | null; body: AstNode[] }> = [];
            let currentCond: string | null = tok.rest;

            while (true) {
                const res = parseTokens(tokens, new Set(['elsif', 'else', 'endif']), cursor);
                branches.push({ cond: currentCond, body: res.nodes });
                const stop = res.stoppedBy;
                if (!stop) break;
                cursor.i++;
                if (stop.tagName === 'endif') break;
                if (stop.tagName === 'elsif') {
                    currentCond = stop.rest;
                } else if (stop.tagName === 'else') {
                    currentCond = null;
                }
            }

            nodes.push({ type: 'if', branches });
        }
    }

    return { nodes };
}

export function resolvePartialFile(allFiles: ThemeFileRecord[], rawIncludePath: string): ThemeFileRecord | undefined {
    const clean = String(rawIncludePath || '').trim().replace(/^\/+|\/+$/g, '').toLowerCase();
    if (!clean) return undefined;
    const withExt = clean.endsWith('.tpl') || clean.endsWith('.html') || clean.endsWith('.css') ? clean : `${clean}.tpl`;

    return allFiles.find((f) => {
        const full = `${f.folder_path}/${f.file_name}`.toLowerCase();
        const withoutExt = full.replace(/\.(tpl|html|css)$/i, '');
        const fileNoExt = f.file_name.toLowerCase().replace(/\.(tpl|html|css)$/i, '');
        return (
            full === clean ||
            full === withExt ||
            withoutExt === clean ||
            f.file_name.toLowerCase() === clean ||
            fileNoExt === clean
        );
    });
}

export function extractIncludedPartials(
    templateContent: string,
    allFiles: ThemeFileRecord[],
    visited = new Set<string>(),
    depth = 0
): ThemeFileRecord[] {
    if (depth >= MAX_INCLUDE_DEPTH || !templateContent) return [];
    const tokens = tokenizeTemplate(templateContent);
    const out: ThemeFileRecord[] = [];
    for (const tok of tokens) {
        if (tok.kind === 'tag' && tok.tagName === 'include') {
            const m = tok.rest.match(/^['"]([^'"]+)['"]/);
            if (!m) continue;
            const partial = resolvePartialFile(allFiles, m[1]);
            if (!partial) continue;
            const visitKey = `${partial.folder_path}/${partial.file_name}`.toLowerCase();
            if (visited.has(visitKey)) continue;
            visited.add(visitKey);
            out.push(partial);
            out.push(...extractIncludedPartials(partial.content, allFiles, visited, depth + 1));
        }
    }
    return out;
}

function renderAst(
    nodes: AstNode[],
    scope: Record<string, any>,
    allFiles: ThemeFileRecord[],
    includeStack: string[],
    rawTrustedContent?: string
): string {
    let out = '';

    for (const node of nodes) {
        if (node.type === 'text') {
            out += node.value;
        } else if (node.type === 'output') {
            if (node.expr === 'content' && rawTrustedContent !== undefined) {
                out += rawTrustedContent;
                continue;
            }
            const val = evaluateExpression(node.expr, scope);
            if (val && typeof val === 'object' && SAFE_RAW_TOKEN in val) {
                out += String(val[SAFE_RAW_TOKEN] ?? '');
            } else {
                out += escapeHtml(val);
            }
        } else if (node.type === 'if') {
            for (const branch of node.branches) {
                if (branch.cond === null || evaluateCondition(branch.cond, scope)) {
                    out += renderAst(branch.body, scope, allFiles, includeStack, rawTrustedContent);
                    break;
                }
            }
        } else if (node.type === 'for') {
            const rawCollection = evaluateExpression(node.collectionExpr, scope);
            const items = Array.isArray(rawCollection) ? rawCollection : [];
            if (items.length === 0) {
                out += renderAst(node.elseBody, scope, allFiles, includeStack, rawTrustedContent);
            } else {
                for (let idx = 0; idx < items.length; idx++) {
                    const childScope = {
                        ...scope,
                        [node.itemVar]: items[idx],
                        forloop: {
                            index: idx + 1,
                            index0: idx,
                            first: idx === 0,
                            last: idx === items.length - 1,
                            length: items.length,
                        },
                    };
                    out += renderAst(node.body, childScope, allFiles, includeStack, rawTrustedContent);
                }
            }
        } else if (node.type === 'include') {
            if (includeStack.length >= MAX_INCLUDE_DEPTH) continue;
            const partial = resolvePartialFile(allFiles, node.path);
            if (!partial) continue;
            const key = `${partial.folder_path}/${partial.file_name}`.toLowerCase();
            if (includeStack.includes(key)) continue;

            const withVal = node.withExpr ? evaluateExpression(node.withExpr, scope) : undefined;
            const partialScope =
                withVal && typeof withVal === 'object' && !Array.isArray(withVal)
                    ? { ...scope, item: withVal, ...withVal }
                    : withVal !== undefined
                      ? { ...scope, item: withVal }
                      : scope;

            const parsed = parseTokens(tokenizeTemplate(partial.content), new Set());
            out += renderAst(parsed.nodes, partialScope, allFiles, [...includeStack, key]);
        }
    }

    return out;
}

export function renderTemplateString(
    template: string,
    scope: Record<string, any>,
    allFiles: ThemeFileRecord[] = [],
    rawTrustedContent?: string
): string {
    const tokens = tokenizeTemplate(template);
    const { nodes } = parseTokens(tokens, new Set());
    return renderAst(nodes, scope, allFiles, [], rawTrustedContent);
}

/**
 * Renders a page file and wraps it inside its assigned layout's `{{ content }}` slot,
 * bundling any sanitized `style` files from `styles/`.
 */
export function renderModularPage(opts: {
    pageFile: ThemeFileRecord;
    allFiles: ThemeFileRecord[];
    data: Record<string, any>;
    website: Record<string, any>;
    params: Record<string, string>;
    designTokens?: Record<string, any>;
}): { html: string; css: string } {
    const { pageFile, allFiles, data, website, params, designTokens = {} } = opts;

    const baseScope: Record<string, any> = {
        data,
        website: {
            ...website,
            logo: website?.logo ? sanitizeSafeUrl(website.logo, '', { allowDataImage: true }) : '',
        },
        params,
        tokens: designTokens,
        site: {
            name: website?.name || 'Campus Portal',
            slug: website?.slug || '',
            email: website?.contact_email || '',
            phone: website?.contact_phone || '',
            address: website?.address || '',
            logo: website?.logo ? sanitizeSafeUrl(website.logo, '', { allowDataImage: true }) : '',
        },
    };

    const renderedPageBody = renderTemplateString(pageFile.content || '', baseScope, allFiles);

    const styleFiles = allFiles.filter((f) => f.file_kind === 'style' && f.is_published !== false);
    const css = scopeCssToContainer(styleFiles.map((s) => s.content || '').join('\n'), MODULAR_CSS_SCOPE);

    const layoutFile =
        (pageFile.layout_file_id
            ? allFiles.find((f) => Number(f.id) === Number(pageFile.layout_file_id) && f.file_kind === 'layout')
            : undefined) ||
        allFiles.find((f) => f.file_kind === 'layout' && `${f.folder_path}/${f.file_name}`.toLowerCase() === 'layouts/main.tpl') ||
        allFiles.find((f) => f.file_kind === 'layout');

    if (!layoutFile) {
        return { html: sanitizeRenderedTemplateHtml(renderedPageBody), css };
    }

    const wrappedHtml = renderTemplateString(
        layoutFile.content || '{{ content }}',
        baseScope,
        allFiles,
        renderedPageBody
    );

    return { html: sanitizeRenderedTemplateHtml(wrappedHtml), css };
}

function sanitizeRenderedTemplateHtml(rawHtml: string): string {
    return sanitizeHtml(rawHtml);
}

function stripCssComments(css: string): string {
    let out = '';
    let i = 0;
    let quote: string | null = null;
    while (i < css.length) {
        const ch = css[i];
        if (quote) {
            out += ch;
            if (ch === quote && css[i - 1] !== '\\') quote = null;
            i++;
        } else if (ch === '"' || ch === "'") {
            quote = ch;
            out += ch;
            i++;
        } else if (ch === '/' && css[i + 1] === '*') {
            const end = css.indexOf('*/', i + 2);
            i = end === -1 ? css.length : end + 2;
        } else {
            out += ch;
            i++;
        }
    }
    return out;
}

function splitSelectors(selectorList: string): string[] {
    const out: string[] = [];
    let current = '';
    let parenDepth = 0;
    let bracketDepth = 0;
    let quote: string | null = null;

    for (let i = 0; i < selectorList.length; i++) {
        const ch = selectorList[i];
        if (quote) {
            current += ch;
            if (ch === quote && selectorList[i - 1] !== '\\') quote = null;
            continue;
        }
        if (ch === '"' || ch === "'") {
            quote = ch;
            current += ch;
        } else if (ch === '(') {
            parenDepth++;
            current += ch;
        } else if (ch === ')') {
            parenDepth = Math.max(0, parenDepth - 1);
            current += ch;
        } else if (ch === '[') {
            bracketDepth++;
            current += ch;
        } else if (ch === ']') {
            bracketDepth = Math.max(0, bracketDepth - 1);
            current += ch;
        } else if (ch === ',' && parenDepth === 0 && bracketDepth === 0) {
            if (current.trim()) out.push(current.trim());
            current = '';
        } else {
            current += ch;
        }
    }
    if (current.trim()) out.push(current.trim());
    return out;
}

function prefixSelector(rawSel: string, scope: string): string {
    const sel = rawSel.trim();
    if (!sel) return '';
    if (sel === scope || sel.startsWith(`${scope} `) || sel.startsWith(`${scope}>`) || sel.startsWith(`${scope}:`) || sel.startsWith(`${scope}.`)) {
        return sel;
    }
    if (sel === ':root' || sel === 'html' || sel === 'body') {
        return scope;
    }
    if (sel === '*') {
        return `${scope} *`;
    }
    const leadingGlobalMatch = sel.match(/^(?::root|html|body)(\s+|>|\+|:|\.|#|\[)(.*)$/i);
    if (leadingGlobalMatch) {
        return `${scope}${leadingGlobalMatch[1]}${leadingGlobalMatch[2]}`;
    }
    return `${scope} ${sel}`;
}

function findMatchingBrace(css: string, openIdx: number): number {
    let depth = 0;
    let quote: string | null = null;
    for (let i = openIdx; i < css.length; i++) {
        const ch = css[i];
        if (quote) {
            if (ch === quote && css[i - 1] !== '\\') quote = null;
        } else if (ch === '"' || ch === "'") {
            quote = ch;
        } else if (ch === '{') {
            depth++;
        } else if (ch === '}') {
            depth--;
            if (depth === 0) return i;
        }
    }
    return -1;
}

/**
 * Scopes sanitized custom modular theme CSS strictly under `.cricen-theme-modular-page`
 * so custom stylesheets cannot leak into global app styles, headers, or modals.
 */
export function scopeCssToContainer(rawCss: string, scope = MODULAR_CSS_SCOPE): string {
    const sanitized = stripCssComments(sanitizeCustomCss(rawCss));
    if (!sanitized.trim()) return '';

    const out: string[] = [];
    let i = 0;
    const len = sanitized.length;

    while (i < len) {
        while (i < len && /\s/.test(sanitized[i])) i++;
        if (i >= len) break;

        const nextBrace = sanitized.indexOf('{', i);
        const nextSemi = sanitized.indexOf(';', i);

        // Standalone statement (e.g. @import / @charset / @namespace) — drop safely
        if (nextSemi !== -1 && (nextBrace === -1 || nextSemi < nextBrace)) {
            i = nextSemi + 1;
            continue;
        }

        if (nextBrace === -1) break;

        const prelude = sanitized.slice(i, nextBrace).trim();
        const closeBrace = findMatchingBrace(sanitized, nextBrace);
        if (closeBrace === -1) break;
        const body = sanitized.slice(nextBrace + 1, closeBrace);
        i = closeBrace + 1;

        if (!prelude) continue;

        if (prelude.startsWith('@')) {
            const atName = prelude.split(/[\s(]/)[0].toLowerCase();
            if (atName === '@media' || atName === '@supports' || atName === '@container' || atName === '@layer' || atName === '@document') {
                const scopedBody = scopeCssToContainer(body, scope);
                if (scopedBody) out.push(`${prelude} { ${scopedBody} }`);
            } else if (atName === '@keyframes' || atName === '@-webkit-keyframes' || atName === '@font-face' || atName === '@property' || atName === '@counter-style') {
                out.push(`${prelude} { ${body.trim()} }`);
            }
            // Drop any other unknown/global at-rule (e.g. @page overrides or @import blocks)
            continue;
        }

        const scopedSelectors = splitSelectors(prelude)
            .map((sel) => prefixSelector(sel, scope))
            .filter(Boolean)
            .join(', ');

        if (scopedSelectors && body.trim()) {
            out.push(`${scopedSelectors} { ${body.trim()} }`);
        }
    }

    return out.join('\n');
}
