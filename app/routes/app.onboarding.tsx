import { useState, useCallback } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import { useLoaderData, useSubmit, useNavigation } from "@remix-run/react";
import {
  Page,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Button,
  Badge,
  Box,
  InlineGrid,
  Thumbnail,
  Banner,
  ProgressBar,
  Icon,
} from "@shopify/polaris";
import {
  CheckCircleIcon,
  ProductIcon,
  OrderIcon,
  SettingsIcon,
} from "@shopify/polaris-icons";
import { authenticate } from "../shopify.server";
import { getOrCreateShop } from "../lib/shop.server";
import { getProducts } from "../services/shopify-api.server";
import { PreOrderService } from "../services/preorder.server";
import prisma from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  const shop = await getOrCreateShop(session);

  if (shop.onboardingCompleted) {
    return redirect("/app");
  }

  const productsResponse = await getProducts(admin, { first: 5 });

  const enabledProducts = await prisma.preOrderProduct.findMany({
    where: { shopId: shop.id, isEnabled: true },
    select: { shopifyProductId: true },
  });

  const enabledIds = new Set(enabledProducts.map((p) => p.shopifyProductId));

  return json({
    products: productsResponse.products.map((p) => ({
      id: p.id,
      title: p.title,
      handle: p.handle,
      imageUrl: p.featuredImage?.url || null,
      enabled: enabledIds.has(p.id),
    })),
    shopId: shop.id,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session, admin } = await authenticate.admin(request);
  const shop = await getOrCreateShop(session);
  const formData = await request.formData();
  const intent = formData.get("intent") as string;

  if (intent === "enable-preorder") {
    const productId = formData.get("productId") as string;
    const productTitle = formData.get("productTitle") as string;
    const productHandle = formData.get("productHandle") as string;
    const imageUrl = formData.get("imageUrl") as string;

    const result = await PreOrderService.enable(
      {
        shopId: shop.id,
        shopifyProductId: productId,
        productTitle,
        productHandle,
        imageUrl: imageUrl || null,
        buttonText: "Pre-Order Now",
      },
      admin
    );

    return json({ success: result.success, error: result.error });
  }

  if (intent === "complete-onboarding") {
    await prisma.shop.update({
      where: { id: shop.id },
      data: { onboardingCompleted: true },
    });
    return redirect("/app");
  }

  return json({ success: false });
};

export default function OnboardingPage() {
  const { products } = useLoaderData<typeof loader>();
  const submit = useSubmit();
  const navigation = useNavigation();
  const isLoading = navigation.state !== "idle";

  const [step, setStep] = useState(1);
  const [enabledProducts, setEnabledProducts] = useState<Set<string>>(
    new Set(products.filter((p) => p.enabled).map((p) => p.id))
  );

  const handleEnablePreOrder = useCallback(
    (product: (typeof products)[0]) => {
      const formData = new FormData();
      formData.set("intent", "enable-preorder");
      formData.set("productId", product.id);
      formData.set("productTitle", product.title);
      formData.set("productHandle", product.handle);
      formData.set("imageUrl", product.imageUrl || "");
      submit(formData, { method: "post" });
      setEnabledProducts((prev) => new Set([...prev, product.id]));
    },
    [submit]
  );

  const handleComplete = useCallback(() => {
    const formData = new FormData();
    formData.set("intent", "complete-onboarding");
    submit(formData, { method: "post" });
  }, [submit]);

  return (
    <Page>
      <Box padding="600">
        <BlockStack gap="600">
          {/* Progress */}
          <Box paddingInline="400">
            <BlockStack gap="200">
              <InlineStack align="space-between">
                <Text as="span" variant="bodySm" tone="subdued">
                  Step {step} of 3
                </Text>
                <Text as="span" variant="bodySm" tone="subdued">
                  {Math.round((step / 3) * 100)}%
                </Text>
              </InlineStack>
              <ProgressBar progress={(step / 3) * 100} size="small" />
            </BlockStack>
          </Box>

          {/* Step 1: Welcome */}
          {step === 1 && (
            <Card>
              <BlockStack gap="500">
                <BlockStack gap="200">
                  <Text as="h1" variant="headingXl">
                    Welcome to PreLaunch!
                  </Text>
                  <Text as="p" variant="bodyLg" tone="subdued">
                    Accept pre-orders on your products in 3 simple steps.
                  </Text>
                </BlockStack>

                <InlineGrid columns={{ xs: 1, sm: 3 }} gap="400">
                  <Card>
                    <BlockStack gap="200" inlineAlign="center">
                      <Icon source={ProductIcon} tone="success" />
                      <Text as="h3" variant="headingSm" alignment="center">
                        Sell Out-of-Stock Products
                      </Text>
                      <Text as="p" variant="bodySm" tone="subdued" alignment="center">
                        Accept orders even when inventory is zero
                      </Text>
                    </BlockStack>
                  </Card>

                  <Card>
                    <BlockStack gap="200" inlineAlign="center">
                      <Icon source={OrderIcon} tone="success" />
                      <Text as="h3" variant="headingSm" alignment="center">
                        Custom Pre-Order Buttons
                      </Text>
                      <Text as="p" variant="bodySm" tone="subdued" alignment="center">
                        Match your brand voice with custom text
                      </Text>
                    </BlockStack>
                  </Card>

                  <Card>
                    <BlockStack gap="200" inlineAlign="center">
                      <Icon source={SettingsIcon} tone="success" />
                      <Text as="h3" variant="headingSm" alignment="center">
                        Automatic Order Tagging
                      </Text>
                      <Text as="p" variant="bodySm" tone="subdued" alignment="center">
                        Pre-orders tagged and tracked automatically
                      </Text>
                    </BlockStack>
                  </Card>
                </InlineGrid>

                <InlineStack align="end">
                  <Button variant="primary" size="large" onClick={() => setStep(2)}>
                    Get Started
                  </Button>
                </InlineStack>
              </BlockStack>
            </Card>
          )}

          {/* Step 2: Enable First Pre-Order */}
          {step === 2 && (
            <Card>
              <BlockStack gap="500">
                <BlockStack gap="200">
                  <Text as="h1" variant="headingXl">
                    Enable Your First Pre-Order
                  </Text>
                  <Text as="p" variant="bodyMd" tone="subdued">
                    Select a product below to enable pre-orders on it. You can always change this later.
                  </Text>
                </BlockStack>

                {products.length === 0 ? (
                  <Banner tone="info">
                    <p>No products found. Add products to your store first, then come back to enable pre-orders.</p>
                  </Banner>
                ) : (
                  <BlockStack gap="300">
                    {products.map((product) => (
                      <Box
                        key={product.id}
                        padding="300"
                        borderRadius="200"
                        background={enabledProducts.has(product.id) ? "bg-surface-success" : "bg-surface-secondary"}
                      >
                        <InlineStack align="space-between" blockAlign="center">
                          <InlineStack gap="300" blockAlign="center">
                            <Thumbnail
                              source={product.imageUrl || ""}
                              alt={product.title}
                              size="small"
                            />
                            <BlockStack gap="050">
                              <Text as="span" variant="bodyMd" fontWeight="semibold">
                                {product.title}
                              </Text>
                              {enabledProducts.has(product.id) && (
                                <Badge tone="success">Pre-Order Enabled</Badge>
                              )}
                            </BlockStack>
                          </InlineStack>

                          {enabledProducts.has(product.id) ? (
                            <Icon source={CheckCircleIcon} tone="success" />
                          ) : (
                            <Button
                              onClick={() => handleEnablePreOrder(product)}
                              loading={isLoading}
                              size="slim"
                            >
                              Enable Pre-Order
                            </Button>
                          )}
                        </InlineStack>
                      </Box>
                    ))}
                  </BlockStack>
                )}

                <InlineStack align="space-between">
                  <Button onClick={() => setStep(1)}>Back</Button>
                  <InlineStack gap="200">
                    <Button variant="plain" onClick={() => setStep(3)}>
                      Skip
                    </Button>
                    <Button
                      variant="primary"
                      onClick={() => setStep(3)}
                      disabled={enabledProducts.size === 0 && products.length > 0}
                    >
                      Next
                    </Button>
                  </InlineStack>
                </InlineStack>
              </BlockStack>
            </Card>
          )}

          {/* Step 3: Complete */}
          {step === 3 && (
            <Card>
              <BlockStack gap="500">
                <BlockStack gap="200" inlineAlign="center">
                  <div style={{ fontSize: 48, textAlign: "center" }}>&#10003;</div>
                  <Text as="h1" variant="headingXl" alignment="center">
                    You're All Set!
                  </Text>
                  <Text as="p" variant="bodyMd" tone="subdued" alignment="center">
                    PreLaunch is ready to accept pre-orders on your store.
                    {enabledProducts.size > 0 &&
                      ` You've enabled pre-orders on ${enabledProducts.size} product${enabledProducts.size > 1 ? "s" : ""}.`}
                  </Text>
                </BlockStack>

                <InlineGrid columns={{ xs: 1, sm: 3 }} gap="300">
                  <a href="/app" style={{ textDecoration: "none" }}>
                    <Card>
                      <BlockStack gap="100" inlineAlign="center">
                        <Text as="span" variant="bodySm" fontWeight="semibold" alignment="center">
                          View Dashboard
                        </Text>
                        <Text as="span" variant="bodySm" tone="subdued" alignment="center">
                          See your analytics
                        </Text>
                      </BlockStack>
                    </Card>
                  </a>
                  <a href="/app/products" style={{ textDecoration: "none" }}>
                    <Card>
                      <BlockStack gap="100" inlineAlign="center">
                        <Text as="span" variant="bodySm" fontWeight="semibold" alignment="center">
                          Manage Products
                        </Text>
                        <Text as="span" variant="bodySm" tone="subdued" alignment="center">
                          Enable more pre-orders
                        </Text>
                      </BlockStack>
                    </Card>
                  </a>
                  <a href="/app/settings" style={{ textDecoration: "none" }}>
                    <Card>
                      <BlockStack gap="100" inlineAlign="center">
                        <Text as="span" variant="bodySm" fontWeight="semibold" alignment="center">
                          Customize Settings
                        </Text>
                        <Text as="span" variant="bodySm" tone="subdued" alignment="center">
                          Button text, emails & more
                        </Text>
                      </BlockStack>
                    </Card>
                  </a>
                </InlineGrid>

                <InlineStack align="space-between">
                  <Button onClick={() => setStep(2)}>Back</Button>
                  <Button variant="primary" size="large" onClick={handleComplete} loading={isLoading}>
                    Complete Setup
                  </Button>
                </InlineStack>
              </BlockStack>
            </Card>
          )}
        </BlockStack>
      </Box>
    </Page>
  );
}
