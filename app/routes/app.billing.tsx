import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import { useLoaderData, useSubmit, useNavigation } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Button,
  Banner,
  ProgressBar,
  Box,
  Badge,
  Divider,
  InlineGrid,
  List,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { getOrCreateShop } from "../lib/shop.server";
import { PLANS, type PlanName } from "../lib/plans";
import {
  createSubscription,
  cancelSubscription,
  syncSubscriptionStatus,
} from "../services/billing.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = await getOrCreateShop(session);

  // Sync subscription status to handle external cancellations
  await syncSubscriptionStatus(admin, shop);

  // Re-fetch shop to get updated plan info after sync
  const updatedShop = await getOrCreateShop(session);

  const url = new URL(request.url);
  const successMessage = url.searchParams.get("success");
  const declinedMessage = url.searchParams.get("declined");

  return json({
    planName: updatedShop.planName as PlanName,
    usage: {
      used: updatedShop.preordersThisMonth,
      limit: updatedShop.preordersLimit,
    },
    successMessage,
    declinedMessage,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = await getOrCreateShop(session);
  const formData = await request.formData();
  const intent = formData.get("intent") as string;

  if (intent === "upgrade") {
    const planName = formData.get("plan") as PlanName;

    if (!planName || !PLANS[planName]) {
      return json({ error: "Invalid plan selected" }, { status: 400 });
    }

    if (planName === "free") {
      // Downgrade to free = cancel subscription
      const result = await cancelSubscription(admin, shop);
      if (result.success) {
        return redirect("/app/billing?success=downgraded");
      }
      return json({ error: result.error || "Failed to cancel subscription" }, { status: 500 });
    }

    const result = await createSubscription(admin, shop, planName);

    if (result.error) {
      return json({ error: result.error }, { status: 500 });
    }

    if (result.confirmationUrl) {
      return redirect(result.confirmationUrl);
    }

    return json({ error: "Failed to create subscription" }, { status: 500 });
  }

  if (intent === "cancel") {
    const result = await cancelSubscription(admin, shop);
    if (result.success) {
      return redirect("/app/billing?success=cancelled");
    }
    return json({ error: result.error || "Failed to cancel subscription" }, { status: 500 });
  }

  return json({ error: "Unknown action" }, { status: 400 });
};

export default function BillingPage() {
  const { planName, usage, successMessage, declinedMessage } =
    useLoaderData<typeof loader>();
  const submit = useSubmit();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  const currentPlan = PLANS[planName] || PLANS.free;
  const isUnlimited = planName === "pro";
  const usagePercent = isUnlimited
    ? 0
    : usage.limit > 0
      ? Math.round((usage.used / usage.limit) * 100)
      : 0;
  const isApproachingLimit = usagePercent >= 80;

  const handleUpgrade = (plan: PlanName) => {
    const formData = new FormData();
    formData.set("intent", "upgrade");
    formData.set("plan", plan);
    submit(formData, { method: "post" });
  };

  const handleCancel = () => {
    const formData = new FormData();
    formData.set("intent", "cancel");
    submit(formData, { method: "post" });
  };

  return (
    <Page>
      <TitleBar title="Billing & Plans" />
      <BlockStack gap="500">
        {successMessage && (
          <Banner
            title={
              successMessage === "downgraded"
                ? "Plan downgraded successfully"
                : successMessage === "cancelled"
                  ? "Subscription cancelled"
                  : "Plan upgraded successfully!"
            }
            tone="success"
            onDismiss={() => {}}
          />
        )}

        {declinedMessage && (
          <Banner
            title="Subscription was not approved. You remain on your current plan."
            tone="warning"
            onDismiss={() => {}}
          />
        )}

        {isApproachingLimit && !isUnlimited && (
          <Banner
            title="You're approaching your pre-order limit"
            tone="warning"
          >
            <p>
              You've used {usage.used} of {usage.limit} pre-orders this month (
              {usagePercent}%). Consider upgrading to get more pre-orders.
            </p>
          </Banner>
        )}

        {/* Current Plan & Usage */}
        <Layout>
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between" blockAlign="center">
                  <BlockStack gap="100">
                    <Text as="h2" variant="headingMd">
                      Current Plan
                    </Text>
                    <InlineStack gap="200" blockAlign="center">
                      <Text as="span" variant="headingLg">
                        {currentPlan.name}
                      </Text>
                      <Badge
                        tone={
                          planName === "pro"
                            ? "success"
                            : planName === "starter"
                              ? "info"
                              : undefined
                        }
                      >
                        {planName === "free"
                          ? "Free"
                          : `$${currentPlan.price}/month`}
                      </Badge>
                    </InlineStack>
                  </BlockStack>
                  {planName !== "free" && (
                    <Button
                      variant="plain"
                      tone="critical"
                      onClick={handleCancel}
                      disabled={isSubmitting}
                    >
                      Cancel subscription
                    </Button>
                  )}
                </InlineStack>

                <Divider />

                <BlockStack gap="200">
                  <InlineStack align="space-between">
                    <Text as="span" variant="bodyMd">
                      Pre-orders this month
                    </Text>
                    <Text as="span" variant="bodyMd" fontWeight="semibold">
                      {isUnlimited
                        ? `${usage.used} (unlimited)`
                        : `${usage.used} / ${usage.limit}`}
                    </Text>
                  </InlineStack>
                  {!isUnlimited && (
                    <ProgressBar
                      progress={usagePercent}
                      tone={isApproachingLimit ? "critical" : "primary"}
                      size="small"
                    />
                  )}
                </BlockStack>
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>

        {/* Plan Comparison */}
        <Text as="h2" variant="headingMd">
          Available Plans
        </Text>

        <InlineGrid columns={{ xs: 1, md: 3 }} gap="400">
          {(Object.entries(PLANS) as [PlanName, (typeof PLANS)[PlanName]][]).map(
            ([key, plan]) => (
              <PlanCard
                key={key}
                planKey={key}
                plan={plan}
                isCurrent={planName === key}
                currentPlanName={planName}
                onSelect={handleUpgrade}
                isSubmitting={isSubmitting}
              />
            )
          )}
        </InlineGrid>
      </BlockStack>
    </Page>
  );
}

function PlanCard({
  planKey,
  plan,
  isCurrent,
  currentPlanName,
  onSelect,
  isSubmitting,
}: {
  planKey: PlanName;
  plan: (typeof PLANS)[PlanName];
  isCurrent: boolean;
  currentPlanName: PlanName;
  onSelect: (plan: PlanName) => void;
  isSubmitting: boolean;
}) {
  const planOrder: Record<PlanName, number> = { free: 0, starter: 1, pro: 2 };
  const isUpgrade = planOrder[planKey] > planOrder[currentPlanName];
  const isDowngrade = planOrder[planKey] < planOrder[currentPlanName];

  return (
    <Card>
      <BlockStack gap="400">
        <BlockStack gap="100">
          <InlineStack align="space-between" blockAlign="center">
            <Text as="h3" variant="headingMd">
              {plan.name}
            </Text>
            {isCurrent && <Badge tone="success">Current</Badge>}
          </InlineStack>
          <Text as="p" variant="headingLg">
            {plan.price === 0 ? "Free" : `$${plan.price}`}
            {plan.price > 0 && (
              <Text as="span" variant="bodySm" tone="subdued">
                {" "}
                /month
              </Text>
            )}
          </Text>
        </BlockStack>

        <Divider />

        <List>
          {plan.features.map((feature, i) => (
            <List.Item key={i}>{feature}</List.Item>
          ))}
        </List>

        <Box paddingBlockStart="200">
          {isCurrent ? (
            <Button disabled fullWidth>
              Current plan
            </Button>
          ) : isUpgrade ? (
            <Button
              variant="primary"
              fullWidth
              onClick={() => onSelect(planKey)}
              disabled={isSubmitting}
              loading={isSubmitting}
            >
              Upgrade to {plan.name}
            </Button>
          ) : isDowngrade ? (
            <Button
              fullWidth
              onClick={() => onSelect(planKey)}
              disabled={isSubmitting}
              loading={isSubmitting}
            >
              Downgrade to {plan.name}
            </Button>
          ) : null}
        </Box>
      </BlockStack>
    </Card>
  );
}
