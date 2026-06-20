import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db.server", () => import("../../test/mocks/db.server"));

import { checkUsageLimit, incrementPreOrderCount } from "./shop.server";
import prisma from "../db.server";

const mockPrisma = vi.mocked(prisma);

describe("checkUsageLimit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns not allowed if shop not found", async () => {
    mockPrisma.shop.findUnique.mockResolvedValue(null);
    const result = await checkUsageLimit("nonexistent");
    expect(result).toEqual({ allowed: false, used: 0, limit: 0, planName: "free" });
  });

  it("allows when under limit", async () => {
    mockPrisma.shop.findUnique.mockResolvedValue({
      preordersThisMonth: 5,
      preordersLimit: 10,
      planName: "free",
      resetDate: new Date(),
    } as any);

    const result = await checkUsageLimit("shop-1");
    expect(result.allowed).toBe(true);
    expect(result.used).toBe(5);
    expect(result.limit).toBe(10);
  });

  it("blocks when at limit", async () => {
    mockPrisma.shop.findUnique.mockResolvedValue({
      preordersThisMonth: 10,
      preordersLimit: 10,
      planName: "free",
      resetDate: new Date(),
    } as any);

    const result = await checkUsageLimit("shop-1");
    expect(result.allowed).toBe(false);
  });

  it("always allows pro plan", async () => {
    mockPrisma.shop.findUnique.mockResolvedValue({
      preordersThisMonth: 9999,
      preordersLimit: 999999,
      planName: "pro",
      resetDate: new Date(),
    } as any);

    const result = await checkUsageLimit("shop-1");
    expect(result.allowed).toBe(true);
    expect(result.limit).toBe(-1);
  });

  it("resets counter on new month", async () => {
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);

    mockPrisma.shop.findUnique.mockResolvedValue({
      preordersThisMonth: 10,
      preordersLimit: 10,
      planName: "free",
      resetDate: lastMonth,
    } as any);
    mockPrisma.shop.update.mockResolvedValue({} as any);

    const result = await checkUsageLimit("shop-1");
    expect(result.allowed).toBe(true);
    expect(result.used).toBe(0);
    expect(mockPrisma.shop.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "shop-1" },
        data: expect.objectContaining({ preordersThisMonth: 0 }),
      })
    );
  });
});

describe("incrementPreOrderCount", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("increments the counter", async () => {
    mockPrisma.shop.update.mockResolvedValue({} as any);
    await incrementPreOrderCount("shop-1");
    expect(mockPrisma.shop.update).toHaveBeenCalledWith({
      where: { id: "shop-1" },
      data: { preordersThisMonth: { increment: 1 } },
    });
  });
});
