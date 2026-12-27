import { ensureRedisReady, fetchFromRedisServer, isRedisConnected } from './redisClient';

const DEFAULT_API_TTL_SECONDS = 60;

function normalizeQueryString(rawUrl: string): string {
  try {
    const u = new URL(rawUrl, 'http://localhost');
    const entries = Array.from(u.searchParams.entries())
      .filter(([k]) => k !== '_' && k !== 't' && k !== 'nocache')
      .sort(([a, av], [b, bv]) => (a === b ? av.localeCompare(bv) : a.localeCompare(b)));
    if (entries.length === 0) return 'default';
    return entries.map(([k, v]) => `${k}=${v}`).join('&').slice(0, 240);
  } catch {
    return 'default';
  }
}

export function buildApiCacheKey(
  namespace: string,
  scopeId: string | number,
  requestUrl: string,
  extra?: string
): string {
  const ns = String(namespace || 'api').replace(/[^a-zA-Z0-9:_-]/g, '_');
  const scope = String(scopeId || 'global').replace(/[^a-zA-Z0-9:_-]/g, '_');
  const qs = normalizeQueryString(requestUrl);
  const suffix = extra ? `:${String(extra).replace(/[^a-zA-Z0-9:_-]/g, '_')}` : '';
  return `api:${ns}:${scope}:${qs}${suffix}`;
}

export async function fetchApiRedisCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlSeconds: number = DEFAULT_API_TTL_SECONDS
): Promise<T> {
  return fetchFromRedisServer<T>(key, fetcher, ttlSeconds);
}

export async function invalidateApiRedisNamespace(
  namespace: string,
  scopeId?: string | number
): Promise<void> {
  try {
    const client = await ensureRedisReady();
    if (!client || !isRedisConnected()) return;
    const ns = String(namespace || 'api').replace(/[^a-zA-Z0-9:_-]/g, '_');
    const pattern =
      scopeId !== undefined && scopeId !== null && String(scopeId) !== ''
        ? `api:${ns}:${String(scopeId).replace(/[^a-zA-Z0-9:_-]/g, '_')}:*`
        : `api:${ns}:*`;

    let cursor = '0';
    do {
      const [nextCursor, keys] = await client.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = nextCursor;
      if (Array.isArray(keys) && keys.length > 0) {
        await client.del(...keys);
      }
    } while (cursor !== '0');
  } catch (err: any) {
    console.warn(`[Redis] Invalidation failed for "${namespace}":`, err?.message || err);
  }
}
