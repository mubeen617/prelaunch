import prisma from "../db.server";

/**
 * Get or create a shop record from the Shopify session
 */
export async function getOrCreateShop(session: {
  shop: string;
  accessToken?: string;
  scope?: string;
}) {
  const { shop: shopifyDomain, accessToken, scope } = session;

  let shopRecord = await prisma.shop.findUnique({
    where: { shopifyDomain },
    include: { settings: true },
  });

  if (!shopRecord) {
    shopRecord = await prisma.shop.create({
      data: {
        shopifyDomain,
        accessToken: accessToken || "",
        scope: scope || "",
        isActive: true,
        settings: {
          create: {},
        },
      },
      include: { settings: true },
    });
  } else if (accessToken && shopRecord.accessToken !== accessToken) {
    // Update access token if changed (re-install)
    shopRecord = await prisma.shop.update({
      where: { id: shopRecord.id },
      data: {
        accessToken,
        scope: scope || shopRecord.scope,
        isActive: true,
        uninstalledAt: null,
      },
      include: { settings: true },
    });
  }

  // Ensure settings exist
  if (!shopRecord.settings) {
    await prisma.shopSettings.create({
      data: { shopId: shopRecord.id },
    });
    shopRecord = await prisma.shop.findUnique({
      where: { id: shopRecord.id },
      include: { settings: true },
    }) as typeof shopRecord;
  }

  return shopRecord;
}

/**
 * Mark a shop as uninstalled
 */
export async function markShopUninstalled(shopifyDomain: string) {
  await prisma.shop.updateMany({
    where: { shopifyDomain },
    data: {
      isActive: false,
      uninstalledAt: new Date(),
    },
  });
}

/**
 * Check if shop has reached their pre-order limit
 */
export async function checkUsageLimit(shopId: string): Promise<{
  allowed: boolean;
  used: number;
  limit: number;
  planName: string;
}> {
  const shop = await prisma.shop.findUnique({
    where: { id: shopId },
    select: {
      preordersThisMonth: true,
      preordersLimit: true,
      planName: true,
      resetDate: true,
    },
  });

  if (!shop) {
    return { allowed: false, used: 0, limit: 0, planName: "free" };
  }

  // Check if we need to reset the counter (monthly reset)
  const now = new Date();
  const resetDate = new Date(shop.resetDate);
  if (now.getMonth() !== resetDate.getMonth() || now.getFullYear() !== resetDate.getFullYear()) {
    await prisma.shop.update({
      where: { id: shopId },
      data: {
        preordersThisMonth: 0,
        resetDate: now,
      },
    });
    return { allowed: true, used: 0, limit: shop.preordersLimit, planName: shop.planName };
  }

  // Pro plan = unlimited
  if (shop.planName === "pro") {
    return { allowed: true, used: shop.preordersThisMonth, limit: -1, planName: shop.planName };
  }

  return {
    allowed: shop.preordersThisMonth < shop.preordersLimit,
    used: shop.preordersThisMonth,
    limit: shop.preordersLimit,
    planName: shop.planName,
  };
}

/**
 * Increment the pre-order count for a shop
 */
export async function incrementPreOrderCount(shopId: string) {
  await prisma.shop.update({
    where: { id: shopId },
    data: {
      preordersThisMonth: { increment: 1 },
    },
  });
}
