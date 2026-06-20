import { describe, it, expect, vi } from "vitest";
import { withRetry } from "./retry.server";

describe("withRetry", () => {
  it("returns result on first success", async () => {
    const fn = vi.fn().mockResolvedValue("ok");
    const result = await withRetry(fn);
    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledOnce();
  });

  it("retries on throttled error and succeeds", async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error("Throttled"))
      .mockResolvedValue("ok");

    const result = await withRetry(fn, { baseDelayMs: 1 });
    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("retries on 429 error", async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error("429 Too Many Requests"))
      .mockResolvedValue("ok");

    const result = await withRetry(fn, { baseDelayMs: 1 });
    expect(result).toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("throws immediately on non-retryable error", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("Not found"));
    await expect(withRetry(fn, { baseDelayMs: 1 })).rejects.toThrow("Not found");
    expect(fn).toHaveBeenCalledOnce();
  });

  it("gives up after max retries", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("Throttled"));
    await expect(withRetry(fn, { maxRetries: 2, baseDelayMs: 1 })).rejects.toThrow("Throttled");
    expect(fn).toHaveBeenCalledTimes(3);
  });
});
