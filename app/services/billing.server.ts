import type { AdminApiContext } from "@shopify/shopify-app-remix/server";
import prisma from "../db.server";
import { PLANS, type PlanName } from "../lib/plans";

export { PLANS, type PlanName };

// ===== GraphQL Mutations =====

const APP_SUBSCRIPTION_CREATE = `#graphql
  mutation appSubscriptionCreate($name: String!, $returnUrl: URL!, $lineItems: [AppSubscriptionLineItemInput!]!) {
    appSubscriptionCreate(name: $name, returnUrl: $returnUrl, lineItems: $lineItems) {
      appSubscription {
        id
        status
      }
      confirmationUrl
      userErrors {
        field
        message
      }
    }
  }
`;

const APP_SUBSCRIPTION_CANCEL = `#graphql
  mutation appSubscriptionCancel($id: ID!) {
    appSubscriptionCancel(id: $id) {
      appSubscription {
        id
        status
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const GET_ACTIVE_SUBSCRIPTIONS = `#graphql
  query getActiveSubscriptions {
    currentAppInstallation {
      activeSubscriptions {
        id
        name
        status
        lineItems {
          plan {
            pricingDetails {
              ... on AppRecurringPricing {
                price {
                  amount
                  currencyCode
                }
                interval
              }
            }
          }
        }
      }
    }
  }
`;

// ===== Types =====

interface ActiveSubscription {
  id: string;
  name: string;
  status: string;
  lineItems: Array<{
    plan: {
      pricingDetails: {
        price: {
          amount: string;
          currencyCode: string;
        };
        interval: string;
      };
    };
  }>;
}

interface ShopRecord {
  id: string;
  shopifyDomain: string;
  planName: string;
  subscriptionId: string | null;
}

// ===== Service Functions =====

/**
 * Create a subscription for the given plan.
 * Returns the confirmation URL that the merchant must visit to approve the charge.
 */
export async function createSubscription(
  admin: AdminApiContext,
  shop: ShopRecord,
  planName: PlanName
): Promise<{ confirmationUrl: string | null; error?: string }> {
  if (planName === "free") {
    return { confirmationUrl: null, error: "Cannot create a subscription for the free plan" };
  }

  const plan = PLANS[planName];

  // Check if shop already has an active subscription to prevent double-billing
  const existing = await getActiveSubscription(admin);
  if (existing) {
    // Cancel existing subscription before creating a new one
    await cancelSubscription(admin, shop);
  }

  const appUrl = process.env.SHOPIFY_APP_URL || "";
  const returnUrl = `${appUrl}/app/billing/callback?shop=${encodeURIComponent(shop.shopifyDomain)}&plan=${planName}`;

  const response = await admin.graphql(APP_SUBSCRIPTION_CREATE, {
    variables: {
      name: `PreLaunch ${plan.name}`,
      returnUrl,
      lineItems: [
        {
          plan: {
            appRecurringPricingDetails: {
              price: {
                amount: plan.price,
                currencyCode: "USD",
              },
              interval: "EVERY_30_DAYS",
            },
          },
        },
      ],
    },
  });

  const json = await response.json();
  const data = json.data?.appSubscriptionCreate;

  if (data?.userErrors?.length > 0) {
    const errorMsg = data.userErrors.map((e: { message: string }) => e.message).join(", ");
    console.error("Billing error:", errorMsg);
    return { confirmationUrl: null, error: errorMsg };
  }

  // Record the billing event as pending
  await prisma.billingEvent.create({
    data: {
      shopId: shop.id,
      eventType: "subscription_created",
      planName,
      price: plan.price,
      chargeId: data?.appSubscription?.id || null,
      status: "pending",
    },
  });

  return { confirmationUrl: data?.confirmationUrl || null };
}

/**
 * Cancel the current active subscription for a shop.
 */
export async function cancelSubscription(
  admin: AdminApiContext,
  shop: ShopRecord
): Promise<{ success: boolean; error?: string }> {
  // Find the active subscription
  const active = await getActiveSubscription(admin);

  if (!active) {
    // No active subscription - just reset to free plan in DB
    await updateShopPlan(shop.id, "free");
    return { success: true };
  }

  const response = await admin.graphql(APP_SUBSCRIPTION_CANCEL, {
    variables: { id: active.id },
  });

  const json = await response.json();
  const data = json.data?.appSubscriptionCancel;

  if (data?.userErrors?.length > 0) {
    const errorMsg = data.userErrors.map((e: { message: string }) => e.message).join(", ");
    console.error("Cancel subscription error:", errorMsg);
    return { success: false, error: errorMsg };
  }

  // Update the shop plan to free
  await updateShopPlan(shop.id, "free");

  // Record billing event
  await prisma.billingEvent.create({
    data: {
      shopId: shop.id,
      eventType: "subscription_cancelled",
      planName: "free",
      price: 0,
      chargeId: active.id,
      status: "cancelled",
    },
  });

  return { success: true };
}

/**
 * Get the currently active subscription for this app installation.
 */
export async function getActiveSubscription(
  admin: AdminApiContext
): Promise<ActiveSubscription | null> {
  const response = await admin.graphql(GET_ACTIVE_SUBSCRIPTIONS);
  const json = await response.json();

  const subscriptions =
    json.data?.currentAppInstallation?.activeSubscriptions || [];

  // Return the first active subscription (there should only be one)
  if (subscriptions.length > 0) {
    return subscriptions[0];
  }

  return null;
}

/**
 * Handle the billing callback after a merchant approves or declines a charge.
 * Called when Shopify redirects back to our app after the billing confirmation page.
 */
export async function handleBillingCallback(
  admin: AdminApiContext,
  shop: ShopRecord,
  planName: PlanName
): Promise<{ success: boolean; declined?: boolean; error?: string }> {
  // Verify subscription is now active
  const activeSubscription = await getActiveSubscription(admin);

  if (!activeSubscription) {
    // The merchant declined the charge
    // Update billing event to reflect decline
    await prisma.billingEvent.updateMany({
      where: {
        shopId: shop.id,
        status: "pending",
        planName,
      },
      data: {
        status: "declined",
      },
    });

    return { success: false, declined: true };
  }

  // Subscription is active - update the shop plan
  await updateShopPlan(shop.id, planName);

  // Update the billing event
  await prisma.billingEvent.updateMany({
    where: {
      shopId: shop.id,
      status: "pending",
      planName,
    },
    data: {
      status: "active",
      chargeId: activeSubscription.id,
    },
  });

  // Store the subscription ID on the shop record
  await prisma.shop.update({
    where: { id: shop.id },
    data: { subscriptionId: activeSubscription.id },
  });

  return { success: true };
}

/**
 * Sync subscription status from Shopify (handles external cancellations).
 * Call this on page load to ensure our DB matches Shopify's state.
 */
export async function syncSubscriptionStatus(
  admin: AdminApiContext,
  shop: ShopRecord
): Promise<void> {
  const activeSubscription = await getActiveSubscription(admin);

  if (!activeSubscription && shop.planName !== "free") {
    // Subscription was cancelled externally (by Shopify or merchant via Shopify admin)
    await updateShopPlan(shop.id, "free");

    await prisma.billingEvent.create({
      data: {
        shopId: shop.id,
        eventType: "subscription_cancelled_external",
        planName: "free",
        price: 0,
        chargeId: shop.subscriptionId,
        status: "cancelled",
      },
    });
  } else if (activeSubscription && shop.planName === "free") {
    // Subscription exists but shop is marked free - determine plan from price
    const price = parseFloat(
      activeSubscription.lineItems?.[0]?.plan?.pricingDetails?.price?.amount || "0"
    );
    let detectedPlan: PlanName = "free";
    if (price >= 29.99) {
      detectedPlan = "pro";
    } else if (price >= 14.99) {
      detectedPlan = "starter";
    }

    if (detectedPlan !== "free") {
      await updateShopPlan(shop.id, detectedPlan);
      await prisma.shop.update({
        where: { id: shop.id },
        data: { subscriptionId: activeSubscription.id },
      });
    }
  }
}

// ===== Internal Helpers =====

async function updateShopPlan(shopId: string, planName: PlanName): Promise<void> {
  const plan = PLANS[planName];
  await prisma.shop.update({
    where: { id: shopId },
    data: {
      planName,
      preordersLimit: plan.preordersLimit === -1 ? 999999 : plan.preordersLimit,
      subscriptionId: planName === "free" ? null : undefined,
    },
  });
}
