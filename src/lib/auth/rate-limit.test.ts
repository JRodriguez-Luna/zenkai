import { describe, expect, it } from "vitest";
import {
  checkRateLimit,
  clientIpFrom,
  createMemoryRateLimitStore,
  resetRateLimit,
  type RateLimitRule,
} from "./rate-limit";

const rule: RateLimitRule = { limit: 3, windowMs: 1_000 };

describe("checkRateLimit", () => {
  it("allows attempts up to the limit", () => {
    const store = createMemoryRateLimitStore();

    expect(checkRateLimit(store, "ip", rule, 0)).toEqual({ allowed: true });
    expect(checkRateLimit(store, "ip", rule, 100)).toEqual({ allowed: true });
    expect(checkRateLimit(store, "ip", rule, 200)).toEqual({ allowed: true });
  });

  it("blocks once the limit is reached and says when to retry", () => {
    const store = createMemoryRateLimitStore();
    for (const now of [0, 100, 200]) checkRateLimit(store, "ip", rule, now);

    expect(checkRateLimit(store, "ip", rule, 300)).toEqual({
      allowed: false,
      retryAfterMs: 700,
    });
  });

  it("starts a fresh window once the old one expires", () => {
    const store = createMemoryRateLimitStore();
    for (const now of [0, 100, 200]) checkRateLimit(store, "ip", rule, now);

    expect(checkRateLimit(store, "ip", rule, 1_000)).toEqual({ allowed: true });
    expect(store.get("ip")).toEqual({ count: 1, resetAt: 2_000 });
  });

  it("reset clears a bucket immediately", () => {
    const store = createMemoryRateLimitStore();
    for (const now of [0, 100, 200]) checkRateLimit(store, "ip", rule, now);
    expect(checkRateLimit(store, "ip", rule, 300).allowed).toBe(false);

    resetRateLimit(store, "ip");

    expect(checkRateLimit(store, "ip", rule, 300)).toEqual({ allowed: true });
  });

  it("tracks buckets independently", () => {
    const store = createMemoryRateLimitStore();
    for (const now of [0, 100, 200]) checkRateLimit(store, "a", rule, now);

    expect(checkRateLimit(store, "b", rule, 200)).toEqual({ allowed: true });
  });
});

describe("createMemoryRateLimitStore", () => {
  it("prunes expired buckets when it grows past the cap", () => {
    const store = createMemoryRateLimitStore(2);
    store.increment("expired-a", 0, 100);
    store.increment("expired-b", 0, 100);
    store.increment("live", 500, 1_000);

    expect(store.size()).toBe(1);
    expect(store.get("live")).toEqual({ count: 1, resetAt: 1_500 });
  });

  it("drops the oldest buckets when everything is still live", () => {
    const store = createMemoryRateLimitStore(2);
    store.increment("a", 0, 1_000);
    store.increment("b", 50, 1_000);
    store.increment("c", 100, 1_000);

    expect(store.size()).toBe(2);
    expect(store.get("a")).toBeUndefined();
    expect(store.get("c")).toEqual({ count: 1, resetAt: 1_100 });
  });
});

describe("clientIpFrom", () => {
  it("uses the last x-forwarded-for entry, the one the proxy appends", () => {
    const requestHeaders = new Headers({
      "x-forwarded-for": "1.2.3.4, 5.6.7.8",
    });
    expect(clientIpFrom(requestHeaders)).toBe("5.6.7.8");
  });

  it("returns the only entry when the header has a single value", () => {
    const requestHeaders = new Headers({ "x-forwarded-for": "203.0.113.7" });
    expect(clientIpFrom(requestHeaders)).toBe("203.0.113.7");
  });

  it("falls back to a constant when there is no proxy header", () => {
    expect(clientIpFrom(new Headers())).toBe("local");
    expect(clientIpFrom(new Headers({ "x-forwarded-for": "  " }))).toBe(
      "local",
    );
  });
});
