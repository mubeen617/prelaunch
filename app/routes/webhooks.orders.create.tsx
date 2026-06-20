import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate, unauthenticated } from "../shopify.server";
import prisma from "../db.server";
import { incrementPreOrderCount } from "../lib/shop.server";
import { EmailService } from "../services/email.server";
import { AppCache } from "../lib/cache.server";
import { updateOrderTags, updateOrderNote } from "../services/shopify-api.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { payload, shop, topic } = await authenticate.webhook(request);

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
        }
      }
    }

    if (hasPreOrderItem) {
      AppCache.invalidate(`dashboard:${shopRecord.id}`);

      // Tag order and add note via Shopify Admin API
      try {
        const { admin } = await unauthenticated.admin(shop);
        const tagName = shopRecord.settings?.tagOrders !== false
          ? (shopRecord.settings?.tagName || "pre-order")
          : null;

        if (tagName) {
          const existingTags = webhookPayload.tags ? webhookPayload.tags.split(",").map((t: string) => t.trim()) : [];
          if (!existingTags.includes(tagName)) {
            await updateOrderTags(admin, webhookPayload.admin_graphql_api_id, [...existingTags, tagName]);
          }
        }

        if (shopRecord.settings?.addOrderNote !== false) {
          const preOrderItems = lineItems.filter((item: any) => preOrderMap.has(String(item.product_id)));
          const shipDates = preOrderItems
            .map((item: any) => preOrderMap.get(String(item.product_id))?.expectedShipDate)
            .filter(Boolean)
            .map((d: Date) => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }));

          const noteText = shipDates.length > 0
            ? `Pre-order: Expected to ship on ${shipDates[0]}`
            : "Pre-order: Ship date pending";
          await updateOrderNote(admin, webhookPayload.admin_graphql_api_id, noteText);
        }
      } catch (tagError) {
        console.error("[Webhook] Failed to tag/note order:", tagError);
      }

      // Send email notification to merchant
      const lastItem = lineItems.find((item: any) => preOrderMap.has(String(item.product_id)));
      const matchedProduct = lastItem ? preOrderMap.get(String(lastItem.product_id)) : null;

      if (matchedProduct) {
        await EmailService.sendPreOrderNotification(shopRecord.id, {
          orderName: webhookPayload.name || `#${webhookPayload.order_number}`,
          customerName: webhookPayload.customer
            ? `${webhookPayload.customer.first_name || ""} ${webhookPayload.customer.last_name || ""}`.trim()
            : null,
          customerEmail: webhookPayload.email || webhookPayload.contact_email || null,
          productTitle: matchedProduct.productTitle,
          quantity: lastItem.quantity,
          totalPrice: parseFloat(lastItem.price) * lastItem.quantity,
          currency: webhookPayload.currency || "USD",
          expectedShipDate: matchedProduct.expectedShipDate,
        });
      }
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
