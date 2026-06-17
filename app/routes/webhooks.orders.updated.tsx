import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { payload, shop, topic } = await authenticate.webhook(request);
  const webhookPayload = payload as any;

  console.log(`[Webhook] orders/updated from ${shop}`, {
    orderId: webhookPayload.admin_graphql_api_id,
  });

  const shopRecord = await prisma.shop.findUnique({
    where: { shopifyDomain: shop },
  });

  if (!shopRecord) {
    return new Response("OK", { status: 200 });
  }

  try {
    await prisma.preOrderOrder.updateMany({
      where: {
        shopId: shopRecord.id,
        shopifyOrderId: webhookPayload.admin_graphql_api_id,
      },
      data: {
        fulfillmentStatus: webhookPayload.fulfillment_status || null,
        financialStatus: webhookPayload.financial_status || null,
        ...(webhookPayload.fulfillment_status === "fulfilled"
          ? { status: "shipped", shippedAt: new Date() }
          : {}),
        ...(webhookPayload.cancel_reason
          ? { status: "cancelled", cancelledAt: new Date() }
          : {}),
      },
    });
  } catch (error) {
    console.error("[Webhook] Error processing orders/updated:", error);
  }

  return new Response("OK", { status: 200 });
};
