import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db.server", () => import("../../test/mocks/db.server"));

import { EmailService } from "./email.server";
import prisma from "../db.server";

const mockPrisma = vi.mocked(prisma);

describe("EmailService.sendPreOrderNotification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.RESEND_API_KEY;
  });

  it("does nothing if shop has email notifications disabled", async () => {
    mockPrisma.shop.findUnique.mockResolvedValue({
      id: "shop-1",
      settings: { emailNotifications: false, notifyOnPreOrder: true },
    } as any);

    await EmailService.sendPreOrderNotification("shop-1", {
      orderName: "#1001",
      customerName: "John",
      customerEmail: "john@example.com",
      productTitle: "Widget",
      quantity: 2,
      totalPrice: 59.99,
      currency: "USD",
      expectedShipDate: new Date("2026-08-01"),
    });

    // No further DB calls or email sends expected
    expect(mockPrisma.shop.findUnique).toHaveBeenCalledOnce();
  });

  it("does nothing if notifyOnPreOrder is false", async () => {
    mockPrisma.shop.findUnique.mockResolvedValue({
      id: "shop-1",
      settings: { emailNotifications: true, notifyOnPreOrder: false },
    } as any);

    await EmailService.sendPreOrderNotification("shop-1", {
      orderName: "#1001",
      customerName: "John",
      customerEmail: "john@example.com",
      productTitle: "Widget",
      quantity: 1,
      totalPrice: 29.99,
      currency: "USD",
      expectedShipDate: null,
    });

    expect(mockPrisma.shop.findUnique).toHaveBeenCalledOnce();
  });

  it("does nothing if no recipient email", async () => {
    mockPrisma.shop.findUnique.mockResolvedValue({
      id: "shop-1",
      email: null,
      settings: {
        emailNotifications: true,
        notifyOnPreOrder: true,
        notificationEmail: null,
      },
    } as any);

    await EmailService.sendPreOrderNotification("shop-1", {
      orderName: "#1001",
      customerName: "John",
      customerEmail: "john@example.com",
      productTitle: "Widget",
      quantity: 1,
      totalPrice: 29.99,
      currency: "USD",
      expectedShipDate: null,
    });

    expect(mockPrisma.shop.findUnique).toHaveBeenCalledOnce();
  });

  it("logs email when no RESEND_API_KEY set", async () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    mockPrisma.shop.findUnique.mockResolvedValue({
      id: "shop-1",
      email: "merchant@store.com",
      settings: {
        emailNotifications: true,
        notifyOnPreOrder: true,
        notificationEmail: null,
      },
    } as any);

    await EmailService.sendPreOrderNotification("shop-1", {
      orderName: "#1001",
      customerName: "John",
      customerEmail: "john@example.com",
      productTitle: "Widget",
      quantity: 2,
      totalPrice: 59.99,
      currency: "USD",
      expectedShipDate: new Date("2026-08-01"),
    });

    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("merchant@store.com")
    );
    consoleSpy.mockRestore();
  });
});

describe("EmailService.sendShipDateReminders", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.RESEND_API_KEY;
  });

  it("returns zero when no active shops", async () => {
    mockPrisma.shop.findMany.mockResolvedValue([]);
    const result = await EmailService.sendShipDateReminders();
    expect(result).toEqual({ sent: 0, errors: 0 });
  });

  it("skips shops with notifications disabled", async () => {
    mockPrisma.shop.findMany.mockResolvedValue([
      { id: "shop-1", isActive: true, settings: { emailNotifications: false } },
    ] as any);

    const result = await EmailService.sendShipDateReminders();
    expect(result).toEqual({ sent: 0, errors: 0 });
  });

  it("skips shops with notifyBeforeShipDate disabled", async () => {
    mockPrisma.shop.findMany.mockResolvedValue([
      {
        id: "shop-1",
        isActive: true,
        settings: { emailNotifications: true, notifyBeforeShipDate: false },
      },
    ] as any);

    const result = await EmailService.sendShipDateReminders();
    expect(result).toEqual({ sent: 0, errors: 0 });
  });

  it("sends reminder when products have matching ship dates", async () => {
    const consoleSpy = vi.spyOn(console, "log").mockImplementation(() => {});

    mockPrisma.shop.findMany.mockResolvedValue([
      {
        id: "shop-1",
        email: "merchant@store.com",
        isActive: true,
        settings: {
          emailNotifications: true,
          notifyBeforeShipDate: true,
          notifyDaysBefore: 3,
          notificationEmail: null,
        },
      },
    ] as any);

    mockPrisma.preOrderProduct.findMany.mockResolvedValue([
      {
        productTitle: "Widget",
        expectedShipDate: new Date(),
        _count: { orders: 5 },
      },
    ] as any);

    const result = await EmailService.sendShipDateReminders();
    expect(result).toEqual({ sent: 1, errors: 0 });
    consoleSpy.mockRestore();
  });
});
