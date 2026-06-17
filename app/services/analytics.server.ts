import prisma from "../db.server";
import { Prisma } from "@prisma/client";

// ===== Types =====

export interface OverviewStats {
  totalPreOrderProducts: number;
  activePreOrderProducts: number;
  totalPreOrders: number;
  totalRevenue: number;
  pendingPreOrders: number;
  shippedPreOrders: number;
  cancelledPreOrders: number;
  currency: string;
}

export interface TimeSeriesPoint {
  date: string;
  count: number;
  revenue: number;
}

export interface TopProduct {
  productTitle: string;
  imageUrl: string | null;
  preOrderCount: number;
  revenue: number;
}

export interface RecentPreOrder {
  id: string;
  orderNumber: string;
  orderName: string;
  customerName: string | null;
  customerEmail: string | null;
  productTitle: string;
  quantity: number;
  totalPrice: number;
  status: string;
  orderCreatedAt: Date;
}

// ===== Service =====

export const AnalyticsService = {
  /**
   * Get overview stats for the dashboard
   */
  async getOverviewStats(shopId: string): Promise<OverviewStats> {
    const [
      totalPreOrderProducts,
      activePreOrderProducts,
      orderStats,
      revenueResult,
    ] = await Promise.all([
      prisma.preOrderProduct.count({ where: { shopId } }),
      prisma.preOrderProduct.count({ where: { shopId, isEnabled: true } }),
      prisma.preOrderOrder.groupBy({
        by: ["status"],
        where: { shopId },
        _count: true,
      }),
      prisma.preOrderOrder.aggregate({
        where: { shopId },
        _sum: { totalPrice: true },
      }),
    ]);

    const statusCounts = orderStats.reduce(
      (acc, item) => {
        acc[item.status] = item._count;
        return acc;
      },
      {} as Record<string, number>
    );

    const totalPreOrders = Object.values(statusCounts).reduce((a, b) => a + b, 0);
    const totalRevenue = Number(revenueResult._sum.totalPrice || 0);

    // Get the shop currency
    const shop = await prisma.shop.findUnique({
      where: { id: shopId },
      select: { currency: true },
    });

    return {
      totalPreOrderProducts,
      activePreOrderProducts,
      totalPreOrders,
      totalRevenue,
      pendingPreOrders: statusCounts["pending"] || 0,
      shippedPreOrders: statusCounts["shipped"] || 0,
      cancelledPreOrders: statusCounts["cancelled"] || 0,
      currency: shop?.currency || "USD",
    };
  },

  /**
   * Get pre-orders over time (for line chart)
   */
  async getPreOrdersOverTime(
    shopId: string,
    days: number = 30
  ): Promise<TimeSeriesPoint[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const orders = await prisma.preOrderOrder.findMany({
      where: {
        shopId,
        orderCreatedAt: { gte: startDate },
      },
      select: {
        orderCreatedAt: true,
        totalPrice: true,
      },
      orderBy: { orderCreatedAt: "asc" },
    });

    // Group by date
    const byDate = new Map<string, { count: number; revenue: number }>();

    // Initialize all dates
    for (let i = 0; i <= days; i++) {
      const d = new Date();
      d.setDate(d.getDate() - (days - i));
      const key = d.toISOString().split("T")[0];
      byDate.set(key, { count: 0, revenue: 0 });
    }

    // Fill in order data
    for (const order of orders) {
      const key = order.orderCreatedAt.toISOString().split("T")[0];
      const existing = byDate.get(key) || { count: 0, revenue: 0 };
      existing.count++;
      existing.revenue += Number(order.totalPrice);
      byDate.set(key, existing);
    }

    return Array.from(byDate.entries()).map(([date, data]) => ({
      date,
      count: data.count,
      revenue: data.revenue,
    }));
  },

  /**
   * Get top pre-order products (for bar chart)
   */
  async getTopProducts(
    shopId: string,
    limit: number = 5
  ): Promise<TopProduct[]> {
    const topProducts = await prisma.preOrderOrder.groupBy({
      by: ["preOrderProductId"],
      where: { shopId },
      _count: true,
      _sum: { totalPrice: true },
      orderBy: { _count: { preOrderProductId: "desc" } },
      take: limit,
    });

    // Fetch product details
    const productIds = topProducts.map((p) => p.preOrderProductId);
    const products = await prisma.preOrderProduct.findMany({
      where: { id: { in: productIds } },
      select: { id: true, productTitle: true, imageUrl: true },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    return topProducts.map((item) => {
      const product = productMap.get(item.preOrderProductId);
      return {
        productTitle: product?.productTitle || "Unknown Product",
        imageUrl: product?.imageUrl || null,
        preOrderCount: item._count,
        revenue: Number(item._sum.totalPrice || 0),
      };
    });
  },

  /**
   * Get recent pre-orders
   */
  async getRecentPreOrders(
    shopId: string,
    limit: number = 10
  ): Promise<RecentPreOrder[]> {
    const orders = await prisma.preOrderOrder.findMany({
      where: { shopId },
      include: {
        preOrderProduct: {
          select: { productTitle: true },
        },
      },
      orderBy: { orderCreatedAt: "desc" },
      take: limit,
    });

    return orders.map((order) => ({
      id: order.id,
      orderNumber: order.orderNumber,
      orderName: order.orderName,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      productTitle: order.preOrderProduct.productTitle,
      quantity: order.quantity,
      totalPrice: Number(order.totalPrice),
      status: order.status,
      orderCreatedAt: order.orderCreatedAt,
    }));
  },

  /**
   * Get all pre-orders with filtering and pagination
   */
  async getPreOrders(
    shopId: string,
    options: {
      status?: string;
      search?: string;
      page?: number;
      limit?: number;
    } = {}
  ) {
    const { status, search, page = 1, limit = 50 } = options;
    const skip = (page - 1) * limit;

    const where: Prisma.PreOrderOrderWhereInput = {
      shopId,
      ...(status && status !== "all" ? { status } : {}),
      ...(search
        ? {
            OR: [
              { orderNumber: { contains: search, mode: "insensitive" as Prisma.QueryMode } },
              { orderName: { contains: search, mode: "insensitive" as Prisma.QueryMode } },
              { customerName: { contains: search, mode: "insensitive" as Prisma.QueryMode } },
              { customerEmail: { contains: search, mode: "insensitive" as Prisma.QueryMode } },
            ],
          }
        : {}),
    };

    const [orders, total] = await Promise.all([
      prisma.preOrderOrder.findMany({
        where,
        include: {
          preOrderProduct: {
            select: {
              productTitle: true,
              imageUrl: true,
              expectedShipDate: true,
            },
          },
        },
        orderBy: { orderCreatedAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.preOrderOrder.count({ where }),
    ]);

    return {
      orders,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  },
};
