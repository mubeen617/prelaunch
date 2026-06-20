import type { LoaderFunctionArgs } from "@remix-run/node";
import { redirect } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { getOrCreateShop } from "../lib/shop.server";
import { PLANS, type PlanName } from "../lib/plans";
import { handleBillingCallback } from "../services/billing.server";

/**
 * Billing callback route.
 * Shopify redirects here after the merchant approves or declines a charge.
 * This route verifies the subscription status and updates the shop's plan accordingly.
 */
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = await getOrCreateShop(session);

  const url = new URL(request.url);
  const planName = url.searchParams.get("plan") as PlanName | null;

  // Validate plan parameter
  if (!planName || !PLANS[planName]) {
    return redirect("/app/billing?error=invalid_plan");
  }

  // Handle the callback - check if subscription was approved
  const result = await handleBillingCallback(admin, shop, planName);

  if (result.success) {
    return redirect("/app/billing?success=upgraded");
  }

  if (result.declined) {
    return redirect("/app/billing?declined=true");
  }

  // Generic error
  return redirect("/app/billing?error=billing_failed");
};
