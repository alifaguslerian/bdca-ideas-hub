interface RateLimitBucket {
  timestamps: number[];
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __bdcaRateLimitBuckets?: Map<string, RateLimitBucket>;
  __bdcaRateLimitLastPrune?: number;
};

const buckets =
  globalForRateLimit.__bdcaRateLimitBuckets ?? new Map<string, RateLimitBucket>();
globalForRateLimit.__bdcaRateLimitBuckets = buckets;

const PRUNE_INTERVAL_MS = 5 * 60 * 1000;

function pruneExpiredBuckets(now: number, maxWindowMs: number): void {
  const lastPrune = globalForRateLimit.__bdcaRateLimitLastPrune ?? 0;
  if (now - lastPrune < PRUNE_INTERVAL_MS) return;

  for (const [key, bucket] of buckets.entries()) {
    const active = bucket.timestamps.filter((ts) => now - ts < maxWindowMs);
    if (active.length === 0) {
      buckets.delete(key);
    } else {
      bucket.timestamps = active;
    }
  }
  globalForRateLimit.__bdcaRateLimitLastPrune = now;
}

export function checkRateLimit(
  scope: string,
  identifier: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  pruneExpiredBuckets(now, Math.max(windowMs, 10 * 60 * 1000));

  const key = `${scope}:${identifier}`;
  const bucket = buckets.get(key) ?? { timestamps: [] };
  const windowStart = now - windowMs;
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > windowStart);

  if (bucket.timestamps.length >= maxRequests) {
    const oldestInWindow = bucket.timestamps[0] ?? now;
    const retryAfterMs = Math.max(1000, oldestInWindow + windowMs - now);
    buckets.set(key, bucket);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - bucket.timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}
