import prisma from "../db.server";

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

async function sendEmail(options: EmailOptions): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.log(`[Email] No RESEND_API_KEY set. Would send to ${options.to}: ${options.subject}`);
    return true;
  }

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(apiKey);

    await resend.emails.send({
      from: "PreLaunch <notifications@prelaunch-app.com>",
      to: options.to,
      subject: options.subject,
      html: options.html,
    });

    return true;
  } catch (error) {
    console.error("[Email] Failed to send:", error);
    return false;
  }
}

function emailWrapper(content: string): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:system-ui,-apple-system,sans-serif;">
<div style="max-width:600px;margin:0 auto;padding:40px 20px;">
<div style="background:#fff;border-radius:12px;padding:32px;border:1px solid #e4e4e7;">
<div style="margin-bottom:24px;padding-bottom:16px;border-bottom:1px solid #f4f4f5;">
<strong style="font-size:20px;color:#111;">PreLaunch</strong>
</div>
${content}
<div style="margin-top:32px;padding-top:16px;border-top:1px solid #f4f4f5;color:#71717a;font-size:12px;">
<p>You received this because you have email notifications enabled in PreLaunch.</p>
<p>Manage your notification preferences in your <a href="https://admin.shopify.com" style="color:#2563eb;">PreLaunch settings</a>.</p>
</div>
</div>
</div>
</body>
</html>`;
}

export const EmailService = {
  async sendPreOrderNotification(
    shopId: string,
    order: {
      orderName: string;
      customerName: string | null;
      customerEmail: string | null;
      productTitle: string;
      quantity: number;
      totalPrice: number;
      currency: string;
      expectedShipDate: Date | null;
    }
  ): Promise<void> {
    const shop = await prisma.shop.findUnique({
      where: { id: shopId },
      include: { settings: true },
    });

    if (!shop?.settings?.emailNotifications || !shop.settings.notifyOnPreOrder) {
      return;
    }

    const to = shop.settings.notificationEmail || shop.email;
    if (!to) return;

    const shipDateStr = order.expectedShipDate
      ? new Date(order.expectedShipDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
      : "Not set";

    const priceStr = new Intl.NumberFormat("en-US", { style: "currency", currency: order.currency }).format(order.totalPrice);

    const html = emailWrapper(`
<h2 style="margin:0 0 16px;font-size:18px;color:#111;">New Pre-Order Received</h2>
<p style="color:#444;line-height:1.6;margin:0 0 20px;">A customer just placed a pre-order on your store.</p>

<table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
<tr><td style="padding:8px 0;color:#71717a;width:140px;">Order</td><td style="padding:8px 0;font-weight:600;">${order.orderName}</td></tr>
<tr><td style="padding:8px 0;color:#71717a;">Customer</td><td style="padding:8px 0;">${order.customerName || order.customerEmail || "Guest"}</td></tr>
<tr><td style="padding:8px 0;color:#71717a;">Product</td><td style="padding:8px 0;">${order.productTitle}</td></tr>
<tr><td style="padding:8px 0;color:#71717a;">Quantity</td><td style="padding:8px 0;">${order.quantity}</td></tr>
<tr><td style="padding:8px 0;color:#71717a;">Total</td><td style="padding:8px 0;font-weight:600;">${priceStr}</td></tr>
<tr><td style="padding:8px 0;color:#71717a;">Expected Ship Date</td><td style="padding:8px 0;">${shipDateStr}</td></tr>
</table>

<a href="https://admin.shopify.com" style="display:inline-block;padding:12px 24px;background:#111;color:#fff;text-decoration:none;border-radius:6px;font-weight:500;">View in PreLaunch</a>
`);

    await sendEmail({
      to,
      subject: `New Pre-Order: ${order.orderName} - ${order.productTitle}`,
      html,
    });
  },

  async sendShipDateReminders(): Promise<{ sent: number; errors: number }> {
    let sent = 0;
    let errors = 0;

    const shops = await prisma.shop.findMany({
      where: { isActive: true },
      include: { settings: true },
    });

    for (const shop of shops) {
      if (!shop.settings?.emailNotifications || !shop.settings.notifyBeforeShipDate) {
        continue;
      }

      const daysBefore = shop.settings.notifyDaysBefore || 3;
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + daysBefore);
      const targetDateStr = targetDate.toISOString().split("T")[0];

      const startOfDay = new Date(targetDateStr + "T00:00:00.000Z");
      const endOfDay = new Date(targetDateStr + "T23:59:59.999Z");

      const products = await prisma.preOrderProduct.findMany({
        where: {
          shopId: shop.id,
          isEnabled: true,
          expectedShipDate: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
        include: {
          _count: { select: { orders: true } },
        },
      });

      if (products.length === 0) continue;

      const to = shop.settings.notificationEmail || shop.email;
      if (!to) continue;

      const productRows = products
        .map((p) => `<tr>
          <td style="padding:8px 12px;border-bottom:1px solid #f4f4f5;">${p.productTitle}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f4f4f5;">${p._count.orders} orders</td>
          <td style="padding:8px 12px;border-bottom:1px solid #f4f4f5;">${p.expectedShipDate?.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</td>
        </tr>`)
        .join("");

      const html = emailWrapper(`
<h2 style="margin:0 0 16px;font-size:18px;color:#111;">Ship Date Reminder</h2>
<p style="color:#444;line-height:1.6;margin:0 0 20px;">The following pre-order products have ship dates in <strong>${daysBefore} days</strong>:</p>

<table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
<thead><tr style="background:#f9fafb;">
<th style="text-align:left;padding:8px 12px;font-weight:600;font-size:13px;">Product</th>
<th style="text-align:left;padding:8px 12px;font-weight:600;font-size:13px;">Pre-Orders</th>
<th style="text-align:left;padding:8px 12px;font-weight:600;font-size:13px;">Ship Date</th>
</tr></thead>
<tbody>${productRows}</tbody>
</table>

<p style="color:#444;line-height:1.6;">Make sure you have inventory ready to fulfill these orders on time.</p>
<a href="https://admin.shopify.com" style="display:inline-block;padding:12px 24px;background:#111;color:#fff;text-decoration:none;border-radius:6px;font-weight:500;">View in PreLaunch</a>
`);

      const success = await sendEmail({
        to,
        subject: `Ship Date Reminder: ${products.length} product${products.length > 1 ? "s" : ""} shipping in ${daysBefore} days`,
        html,
      });

      if (success) sent++;
      else errors++;
    }

    return { sent, errors };
  },
};
