import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { EmailService } from "../services/email.server";
import { rateLimit } from "../lib/rate-limit.server";

function verifyCronSecret(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;

  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${secret}`;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  if (!verifyCronSecret(request)) {
    return json({ error: "Unauthorized" }, { status: 401 });
  }

  const { allowed } = rateLimit("cron:ship-date-reminders", 2, 3600_000);
  if (!allowed) {
    return json({ error: "Rate limited" }, { status: 429 });
  }

  const result = await EmailService.sendShipDateReminders();
  return json({ success: true, ...result });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  if (!verifyCronSecret(request)) {
    return json({ error: "Unauthorized" }, { status: 401 });
  }

  const { allowed } = rateLimit("cron:ship-date-reminders", 2, 3600_000);
  if (!allowed) {
    return json({ error: "Rate limited" }, { status: 429 });
  }

  const result = await EmailService.sendShipDateReminders();
  return json({ success: true, ...result });
};
