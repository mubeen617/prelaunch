import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { incrementPreOrderCount } from "../lib/shop.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { payload, shop, topic } = await authenticate.webhook(request);

  console.log(`[Webhook] orders/create from ${shop}`, {
    orderId: (payload as any).admin_graphql_api_id,
    orderNumber: (payload as any).order_number,
  });

  // Log the webhook
  const shopRecord = await prisma.shop.findUnique({
    where: { shopifyDomain: shop },
    include: { settings: true },
  });

  await prisma.webhookLog.create({
    data: {
      shopId: shopRecord?.id,
      topic: topic as string,
      payload: payload as object,
    },
  });

  if (!shopRecord) {
    console.log(`[Webhook] Shop not found: ${shop}`);
    return new Response("OK", { status: 200 });
  }

  try {
    const webhookPayload = payload as any;
    // Check if order contains pre-order products
    const lineItems = webhookPayload.line_items || [];
    const preOrderProducts = await prisma.preOrderProduct.findMany({
      where: {
        shopId: shopRecord.id,
        isEnabled: true,
      },
    });

    // Create a lookup map by Shopify product ID (numeric part)
    const preOrderMap = new Map(
      preOrderProducts.map((p) => {
        const numericId = p.shopifyProductId.replace("gid://shopify/Product/", "");
        return [numericId, p];
      })
    );

    let hasPreOrderItem = false;

    for (const item of lineItems) {
      const productId = String(item.product_id);
      const preOrderProduct = preOrderMap.get(productId);

      if (preOrderProduct) {
        hasPreOrderItem = true;

        // Create pre-order record
        await prisma.preOrderOrder.create({
          data: {
            shopId: shopRecord.id,
            preOrderProductId: preOrderProduct.id,
            shopifyOrderId: webhookPayload.admin_graphql_api_id,
            orderNumber: String(webhookPayload.order_number),
            orderName: webhookPayload.name || `#${webhookPayload.order_number}`,
            customerId: webhookPayload.customer?.id ? String(webhookPayload.customer.id) : null,
            customerEmail: webhookPayload.email || webhookPayload.contact_email || null,
            customerName: webhookPayload.customer
              ? `${webhookPayload.customer.first_name || ""} ${webhookPayload.customer.last_name || ""}`.trim()
              : null,
            quantity: item.quantity,
            pricePerItem: parseFloat(item.price),
            totalPrice: parseFloat(item.price) * item.quantity,
            currency: webhookPayload.currency || "USD",
            expectedShipDate: preOrderProduct.expectedShipDate,
            status: "pending",
            fulfillmentStatus: webhookPayload.fulfillment_status || "unfulfilled",
            financialStatus: webhookPayload.financial_status || "pending",
            orderCreatedAt: new Date(webhookPayload.created_at),
          },
        });

        // Increment count on the product
        await prisma.preOrderProduct.update({
          where: { id: preOrderProduct.id },
          data: { currentCount: { increment: item.quantity } },
        });

        // Increment shop monthly count
        await incrementPreOrderCount(shopRecord.id);

        // Check if max quantity reached and auto-disable
        if (
          preOrderProduct.maxQuantity &&
          preOrderProduct.currentCount + item.quantity >= preOrderProduct.maxQuantity
        ) {
          await prisma.preOrderProduct.update({
            where: { id: preOrderProduct.id },
            data: {
              isEnabled: false,
              disabledAt: new Date(),
            },
          });
          console.log(
            `[Webhook] Auto-disabled pre-order for ${preOrderProduct.productTitle} (max quantity reached)`
          );
        }
      }
    }

    if (hasPreOrderItem) {
      console.log(
        `[Webhook] Pre-order detected in order ${webhookPayload.name} from ${shop}`
      );
    }

    // Mark webhook as processed
    await prisma.webhookLog.updateMany({
      where: {
        shopId: shopRecord.id,
        topic: topic as string,
        processed: false,
      },
      data: {
        processed: true,
        processedAt: new Date(),
      },
    });
  } catch (error) {
    console.error("[Webhook] Error processing orders/create:", error);

    await prisma.webhookLog.updateMany({
      where: {
        shopId: shopRecord.id,
        topic: topic as string,
        processed: false,
      },
      data: {
        processed: true,
        processedAt: new Date(),
        processingError: error instanceof Error ? error.message : "Unknown error",
      },
    });
  }

  return new Response("OK", { status: 200 });
};
