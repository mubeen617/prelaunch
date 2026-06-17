import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { payload, shop, topic } = await authenticate.webhook(request);

  console.log(`[GDPR] shop/redact from ${shop}`);

  const shopRecord = await prisma.shop.findUnique({
    where: { shopifyDomain: shop },
  });

  if (shopRecord) {
    await prisma.shop.delete({
      where: { id: shopRecord.id },
    });
  }

  return new Response("OK", { status: 200 });
};
