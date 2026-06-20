import { describe, it, expect } from "vitest";
import { PLANS, type PlanName } from "../lib/plans";

describe("PLANS constant", () => {
  it("has three plan tiers", () => {
    expect(Object.keys(PLANS)).toEqual(["free", "starter", "pro"]);
  });

  it("free plan has price 0 and 10 pre-orders limit", () => {
    expect(PLANS.free.price).toBe(0);
    expect(PLANS.free.preordersLimit).toBe(10);
  });

  it("starter plan has price 14.99 and 100 pre-orders limit", () => {
    expect(PLANS.starter.price).toBe(14.99);
    expect(PLANS.starter.preordersLimit).toBe(100);
  });

  it("pro plan has price 29.99 and unlimited pre-orders", () => {
    expect(PLANS.pro.price).toBe(29.99);
    expect(PLANS.pro.preordersLimit).toBe(-1);
  });

  it("each plan has features array", () => {
    for (const key of Object.keys(PLANS) as PlanName[]) {
      expect(Array.isArray(PLANS[key].features)).toBe(true);
      expect(PLANS[key].features.length).toBeGreaterThan(0);
    }
  });

  it("plans are ordered by price ascending", () => {
    const prices = Object.values(PLANS).map((p) => p.price);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it("plans are ordered by pre-orders limit ascending (pro = unlimited)", () => {
    expect(PLANS.free.preordersLimit).toBeLessThan(PLANS.starter.preordersLimit);
    expect(PLANS.pro.preordersLimit).toBe(-1);
  });
});
