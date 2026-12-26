'use client';
import React, { createContext, useContext } from 'react';
import { MODULAR_API_CATALOG, normalizeApiBindingPath } from 'src/lib/themes/engine/apiCatalog';
import { sanitizeSafeUrl } from 'src/lib/themes/validation';

export interface CraftDataScopeValue {
  item: Record<string, any> | null;
  data: Record<string, any> | null;
  endpoint: string | null;
}

export const CraftDataContext = createContext<CraftDataScopeValue>({
  item: null,
  data: null,
  endpoint: null,
});

export function useCraftDataScope(): CraftDataScopeValue {
  return useContext(CraftDataContext);
}

const ALLOWED_PUBLIC_PREFIXES = MODULAR_API_CATALOG.map((spec) =>
  spec.api.replace(/\/\[[^\]]+\]/g, '').toLowerCase()
);

/**
 * Strict allowlist validator ensuring Craft.js components can ONLY bind approved
 * public `/api/[domain]/home/*` endpoints (never admin/private/external URLs).
 */
export function isAllowedPublicEndpoint(rawEndpoint: string): boolean {
  if (!rawEndpoint) return false;
  const clean = normalizeApiBindingPath(rawEndpoint).split('?')[0].toLowerCase().replace(/^\/+/, '');
  if (!clean || clean.includes('..') || clean.includes('admin') || clean.includes('developer') || clean.includes('creator')) {
    return false;
  }
  return ALLOWED_PUBLIC_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`));
}

/**
 * Safe nested dot-path getter blocking prototype chain keys.
 */
export function getSafePath(obj: any, path: string): any {
  if (!obj || typeof obj !== 'object' || !path) return undefined;
  const parts = String(path).trim().split('.').filter(Boolean);
  let cur: any = obj;
  for (const part of parts) {
    if (part === '__proto__' || part === 'constructor' || part === 'prototype') return undefined;
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined;
    if (!Object.prototype.hasOwnProperty.call(cur, part)) return undefined;
    cur = cur[part];
  }
  return cur;
}

/**
 * Resolves `{{ item.key }}`, `{{ data.key }}`, `{{ params.key }}`, and legacy `{{ key }}`
 * placeholders against the active Craft.js data scope.
 */
export function resolveBindingExpression(
  template: string,
  scope: {
    item?: Record<string, any> | null;
    data?: Record<string, any> | null;
    params?: Record<string, string>;
  }
): string {
  if (!template) return '';
  const str = String(template);
  if (!str.includes('{{')) return str;

  return str.replace(/\{\{\s*([a-zA-Z0-9_.]+)\s*\}\}/g, (_m, rawExpr: string) => {
    const expr = rawExpr.trim();
    if (expr.startsWith('item.')) {
      const val = getSafePath(scope.item, expr.slice(5));
      return val === null || val === undefined ? '' : String(val);
    }
    if (expr.startsWith('data.')) {
      const val = getSafePath(scope.data, expr.slice(5));
      return val === null || val === undefined ? '' : String(val);
    }
    if (expr.startsWith('params.')) {
      const val = getSafePath(scope.params, expr.slice(7));
      return val === null || val === undefined ? '' : String(val);
    }
    const fromItem = getSafePath(scope.item, expr);
    if (fromItem !== undefined && fromItem !== null) return String(fromItem);
    const fromData = getSafePath(scope.data, expr);
    if (fromData !== undefined && fromData !== null) return String(fromData);
    return '';
  });
}

export type BoundFormatter = '' | 'date' | 'date-iso' | 'currency' | 'truncate' | 'upper' | 'lower';

export function formatBoundValue(val: any, formatter?: BoundFormatter | string): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
  if (!formatter) return str;

  switch (formatter) {
    case 'date': {
      const d = new Date(str);
      return Number.isNaN(d.getTime())
        ? str
        : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
    case 'date-iso': {
      const d = new Date(str);
      return Number.isNaN(d.getTime()) ? str : d.toISOString().slice(0, 10);
    }
    case 'currency': {
      const num = Number(str);
      return Number.isFinite(num) ? `৳${num.toLocaleString()}` : str;
    }
    case 'truncate':
      return str.length > 120 ? `${str.slice(0, 120).trimEnd()}...` : str;
    case 'upper':
      return str.toUpperCase();
    case 'lower':
      return str.toLowerCase();
    default:
      return str;
  }
}

/**
 * Interpolates a dynamic route pattern (e.g. `/notices/{{ item.slug }}`) and always
 * sanitizes the final URL through `sanitizeSafeUrl()`.
 */
export function sanitizeBoundUrl(
  rawPattern: string,
  scope: {
    item?: Record<string, any> | null;
    data?: Record<string, any> | null;
    params?: Record<string, string>;
  }
): string {
  const interpolated = resolveBindingExpression(String(rawPattern || ''), scope);
  return sanitizeSafeUrl(interpolated, '#');
}

/**
 * Extracts clickable sample keys from a `MODULAR_API_CATALOG` endpoint specification
 * for the one-click Key Picker inside `CraftInspector.tsx`.
 */
export function getCatalogKeysForEndpoint(rawEndpoint?: string | null): string[] {
  if (!rawEndpoint) {
    return ['title', 'slug', 'description', 'summary', 'image', 'published_date', 'name', 'designation', 'price'];
  }
  const clean = normalizeApiBindingPath(rawEndpoint).split('?')[0].toLowerCase().replace(/^\/+/, '');
  const spec = MODULAR_API_CATALOG.find(
    (s) => s.api.toLowerCase() === clean || s.api.replace(/\/\[[^\]]+\]/g, '').toLowerCase() === clean
  );
  const sample = spec?.samplePayload;
  if (!sample) return ['id', 'title', 'slug', 'description', 'image'];
  const row = Array.isArray(sample.data)
    ? sample.data[0]
    : sample.activeWindow && typeof sample.activeWindow === 'object'
      ? sample.activeWindow
      : sample;
  if (!row || typeof row !== 'object') return ['id', 'title', 'slug', 'description', 'image'];
  return Object.keys(row).slice(0, 24);
}
