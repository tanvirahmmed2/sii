import { ensureRedisReady, getRedisClient, isRedisConnected } from 'src/lib/redis/redisClient';

export async function enqueueWebsiteNotificationJob(
  websiteId: number | string,
  channel: 'sms' | 'email',
  jobPayload: Record<string, any>
): Promise<{ queuedInRedis: boolean; queueLength: number }> {
  const numId = Number(websiteId);
  if (!Number.isFinite(numId) || numId <= 0) {
    return { queuedInRedis: false, queueLength: 0 };
  }
  try {
    const client = (await ensureRedisReady()) || getRedisClient();
    if (!client || !isRedisConnected()) {
      return { queuedInRedis: false, queueLength: 0 };
    }
    const key = `comm:queue:${channel}:${numId}`;
    const safeItem = JSON.stringify({
      ...jobPayload,
      queuedAt: new Date().toISOString(),
    });
    const queueLength = await client.rpush(key, safeItem);
    await client.expire(key, 86400);
    return { queuedInRedis: true, queueLength: Number(queueLength || 0) };
  } catch {
    return { queuedInRedis: false, queueLength: 0 };
  }
}

export async function dequeueWebsiteNotificationJob(
  websiteId: number | string,
  channel: 'sms' | 'email'
): Promise<Record<string, any> | null> {
  const numId = Number(websiteId);
  if (!Number.isFinite(numId) || numId <= 0) return null;
  try {
    const client = getRedisClient();
    if (!client || !isRedisConnected()) return null;
    const raw = await client.lpop(`comm:queue:${channel}:${numId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
