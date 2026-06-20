import { describe, it, expect, beforeEach, vi } from "vitest";
import { rateLimit, resetRateLimit } from "./rate-limit.server";

describe("rateLimit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetRateLimit("test-key");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows requests within limit", () => {
    const result = rateLimit("test-key", 5, 60000);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(4);
  });

  it("blocks after limit reached", () => {
    for (let i = 0; i < 5; i++) {
      rateLimit("test-key", 5, 60000);
    }
    const result = rateLimit("test-key", 5, 60000);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it("resets after window expires", () => {
    for (let i = 0; i < 5; i++) {
      rateLimit("test-key", 5, 60000);
    }
    vi.advanceTimersByTime(60001);
    const result = rateLimit("test-key", 5, 60000);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(4);
  });

  it("tracks keys independently", () => {
    for (let i = 0; i < 5; i++) {
      rateLimit("key-a", 5, 60000);
    }
    const result = rateLimit("key-b", 5, 60000);
    expect(result.allowed).toBe(true);
  });

  it("returns correct resetAt timestamp", () => {
    const now = Date.now();
    const result = rateLimit("test-key", 5, 60000);
    expect(result.resetAt).toBe(now + 60000);
  });
});
