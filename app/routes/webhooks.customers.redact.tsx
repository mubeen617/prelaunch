import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { payload, shop, topic } = await authenticate.webhook(request);
  const webhookPayload = payload as any;

  console.log(`[GDPR] customers/redact from ${shop}`);

  const shopRecord = await prisma.shop.findUnique({
    where: { shopifyDomain: shop },
  });

  if (shopRecord && webhookPayload.customer?.id) {
    await prisma.preOrderOrder.updateMany({
      where: {
        shopId: shopRecord.id,
        customerId: String(webhookPayload.customer.id),
      },
      data: {
        customerName: null,
        customerEmail: null,
        customerId: null,
      },
    });
  }

  return new Response("OK", { status: 200 });
};
