import "server-only";

interface RateBucket {
  timestamps: number[];
}

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 15;
const MAX_TRACKED_KEYS = 500;

const buckets = new Map<string, RateBucket>();

function pruneOldEntries(now: number) {
  if (buckets.size <= MAX_TRACKED_KEYS) {
    return;
  }
  for (const [key, bucket] of buckets.entries()) {
    const recent = bucket.timestamps.filter((t) => now - t < WINDOW_MS);
    if (recent.length === 0) {
      buckets.delete(key);
    } else {
      bucket.timestamps = recent;
    }
  }
}

export function extractClientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  return realIp || "local-client";
}

/**
 * Lightweight sliding-window in-memory rate limiter for the Route Handler boundary.
 */
export function checkRateLimit(clientKey: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  pruneOldEntries(now);

  const bucket = buckets.get(clientKey) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => now - t < WINDOW_MS);

  if (bucket.timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((WINDOW_MS - (now - oldest)) / 1000)
    );
    buckets.set(clientKey, bucket);
    return { allowed: false, retryAfterSeconds };
  }

  bucket.timestamps.push(now);
  buckets.set(clientKey, bucket);
  return { allowed: true, retryAfterSeconds: 0 };
}
