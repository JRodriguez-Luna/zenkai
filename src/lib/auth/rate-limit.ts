/**
 * Small fixed-window rate limiter for the auth server actions. Better Auth's
 * own limiter only runs for requests through its HTTP router, and these
 * actions call `auth.api` directly, so they need their own check.
 */

export type RateLimitEntry = {
  count: number;
  resetAt: number;
};

export type RateLimitRule = {
  /** Attempts allowed in one window. */
  limit: number;
  /** Window length in milliseconds. */
  windowMs: number;
};

export type RateLimitResult =
  { allowed: true } | { allowed: false; retryAfterMs: number };

/**
 * The actions only need these three operations, so a Postgres-backed store can
 * replace the in-memory one later without touching them.
 */
export type RateLimitStore = {
  get(key: string): RateLimitEntry | undefined;
  increment(key: string, now: number, windowMs: number): RateLimitEntry;
  reset(key: string): void;
};

export type MemoryRateLimitStore = RateLimitStore & {
  size(): number;
};

export const DEFAULT_MAX_ENTRIES = 10_000;

export function createMemoryRateLimitStore(
  maxEntries = DEFAULT_MAX_ENTRIES,
): MemoryRateLimitStore {
  const entries = new Map<string, RateLimitEntry>();

  function prune(now: number) {
    for (const [key, entry] of entries) {
      if (now >= entry.resetAt) entries.delete(key);
    }
    // Still over the cap: drop the oldest buckets (a Map keeps insertion order).
    for (const key of entries.keys()) {
      if (entries.size <= maxEntries) break;
      entries.delete(key);
    }
  }

  return {
    get(key) {
      return entries.get(key);
    },
    increment(key, now, windowMs) {
      const existing = entries.get(key);
      const entry =
        existing && now < existing.resetAt
          ? { count: existing.count + 1, resetAt: existing.resetAt }
          : { count: 1, resetAt: now + windowMs };
      entries.set(key, entry);
      if (entries.size > maxEntries) prune(now);
      return entry;
    },
    reset(key) {
      entries.delete(key);
    },
    size() {
      return entries.size;
    },
  };
}

/** Count one attempt and say whether it fits in the rule's window. */
export function checkRateLimit(
  store: RateLimitStore,
  key: string,
  rule: RateLimitRule,
  now = Date.now(),
): RateLimitResult {
  const existing = store.get(key);

  if (!existing || now >= existing.resetAt) {
    store.reset(key);
    store.increment(key, now, rule.windowMs);
    return { allowed: true };
  }

  if (existing.count >= rule.limit) {
    return {
      allowed: false,
      retryAfterMs: Math.max(0, existing.resetAt - now),
    };
  }

  store.increment(key, now, rule.windowMs);
  return { allowed: true };
}

export function resetRateLimit(store: RateLimitStore, key: string) {
  store.reset(key);
}

export const SIGN_IN_IP_RULE: RateLimitRule = {
  limit: 10,
  windowMs: 10 * 60_000,
};

export const SIGN_IN_EMAIL_RULE: RateLimitRule = {
  limit: 5,
  windowMs: 15 * 60_000,
};

export const SIGN_UP_IP_RULE: RateLimitRule = {
  limit: 5,
  windowMs: 60 * 60_000,
};

export const rateLimitKeys = {
  signInIp: (ip: string) => `sign-in:ip:${ip}`,
  signInEmail: (email: string) => `sign-in:email:${email}`,
  signUpIp: (ip: string) => `sign-up:ip:${ip}`,
};

/**
 * Client IP for rate limiting. This assumes the app runs behind Vercel's
 * proxy, which appends the real client address to `x-forwarded-for`, so the
 * last entry is the one the platform wrote. Earlier entries come from the
 * client and can be forged to dodge the per-IP limits. Locally there is no
 * proxy, so every request shares the "local" bucket.
 */
export function clientIpFrom(requestHeaders: {
  get(name: string): string | null;
}): string {
  const forwarded = requestHeaders.get("x-forwarded-for");
  const last = forwarded?.split(",").pop()?.trim();
  return last ? last : "local";
}

// In-memory limits are per server instance and reset on a cold start, so this
// is best effort: spreading attempts over several instances, or waiting for a
// restart, gets around it. Move this to a Postgres-backed RateLimitStore
// (bucket, count, reset_at) before launch.
export const authRateLimitStore = createMemoryRateLimitStore();
