import { describe, it, expect, beforeEach, vi } from "vitest";
import { AppCache } from "./cache.server";

describe("AppCache", () => {
  beforeEach(() => {
    AppCache.clear();
  });

  it("returns null for missing keys", () => {
    expect(AppCache.get("missing")).toBeNull();
  });

  it("stores and retrieves values", () => {
    AppCache.set("key", { foo: "bar" }, 60000);
    expect(AppCache.get("key")).toEqual({ foo: "bar" });
  });

  it("expires entries after TTL", () => {
    vi.useFakeTimers();
    AppCache.set("key", "value", 1000);
    expect(AppCache.get("key")).toBe("value");

    vi.advanceTimersByTime(1001);
    expect(AppCache.get("key")).toBeNull();
    vi.useRealTimers();
  });

  it("invalidates specific keys", () => {
    AppCache.set("key1", "a", 60000);
    AppCache.set("key2", "b", 60000);
    AppCache.invalidate("key1");
    expect(AppCache.get("key1")).toBeNull();
    expect(AppCache.get("key2")).toBe("b");
  });

  it("invalidates by pattern", () => {
    AppCache.set("shop:123:stats", "a", 60000);
    AppCache.set("shop:123:orders", "b", 60000);
    AppCache.set("shop:456:stats", "c", 60000);
    AppCache.invalidatePattern("shop:123");
    expect(AppCache.get("shop:123:stats")).toBeNull();
    expect(AppCache.get("shop:123:orders")).toBeNull();
    expect(AppCache.get("shop:456:stats")).toBe("c");
  });

  it("reports correct size", () => {
    AppCache.set("a", 1, 60000);
    AppCache.set("b", 2, 60000);
    expect(AppCache.size()).toBe(2);
  });
});
