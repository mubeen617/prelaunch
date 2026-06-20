import type { LoaderFunctionArgs } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Page,
  Layout,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Badge,
  Box,
  InlineGrid,
  Divider,
  EmptyState,
  Icon,
  Bleed,
} from "@shopify/polaris";
import {
  OrderIcon,
  ProductIcon,
  CashDollarIcon,
  ClockIcon,
  CheckCircleIcon,
  XCircleIcon,
} from "@shopify/polaris-icons";
import { TitleBar } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { getOrCreateShop } from "../lib/shop.server";
import { AnalyticsService } from "../services/analytics.server";
import { AppCache } from "../lib/cache.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);

  const shop = await getOrCreateShop(session);

  if (!shop.onboardingCompleted) {
    throw redirect("/app/onboarding");
  }

  const cacheKey = `dashboard:${shop.id}`;
  let dashboardData = AppCache.get<{
    stats: Awaited<ReturnType<typeof AnalyticsService.getOverviewStats>>;
    recentOrders: Awaited<ReturnType<typeof AnalyticsService.getRecentPreOrders>>;
    chartData: Awaited<ReturnType<typeof AnalyticsService.getPreOrdersOverTime>>;
    topProducts: Awaited<ReturnType<typeof AnalyticsService.getTopProducts>>;
  }>(cacheKey);

  if (!dashboardData) {
    const [stats, recentOrders, chartData, topProducts] = await Promise.all([
      AnalyticsService.getOverviewStats(shop.id),
      AnalyticsService.getRecentPreOrders(shop.id, 10),
      AnalyticsService.getPreOrdersOverTime(shop.id, 30),
      AnalyticsService.getTopProducts(shop.id, 5),
    ]);
    dashboardData = { stats, recentOrders, chartData, topProducts };
    AppCache.set(cacheKey, dashboardData, 30_000);
  }

  return json({
    stats: dashboardData.stats,
    recentOrders: dashboardData.recentOrders.map((o) => ({
      ...o,
      orderCreatedAt: o.orderCreatedAt.toISOString(),
    })),
    chartData: dashboardData.chartData,
    topProducts: dashboardData.topProducts,
    shopName: shop.name || shop.shopifyDomain,
    planName: shop.planName,
    usage: {
      used: shop.preordersThisMonth,
      limit: shop.preordersLimit,
    },
  });
};

function formatCurrency(amount: number, currency: string = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getStatusBadge(status: string) {
  switch (status) {
    case "pending":
      return <Badge tone="attention">Pending</Badge>;
    case "shipped":
      return <Badge tone="success">Shipped</Badge>;
    case "cancelled":
      return <Badge tone="critical">Cancelled</Badge>;
    default:
      return <Badge>{status}</Badge>;
  }
}

export default function Dashboard() {
  const { stats, recentOrders, topProducts, planName, usage } =
    useLoaderData<typeof loader>();

  const hasData = stats.totalPreOrders > 0;

  return (
    <Page title="Dashboard">
      <TitleBar title="PreLaunch Dashboard" />
      <BlockStack gap="600">
        {/* Usage Banner */}
        {planName !== "pro" && (
          <Card>
            <InlineStack align="space-between" blockAlign="center">
              <InlineStack gap="200" blockAlign="center">
                <Icon source={ClockIcon} tone="base" />
                <Text as="span" variant="bodySm">
                  {usage.used} of {usage.limit} pre-orders used this month
                </Text>
              </InlineStack>
              <Badge
                tone={
                  usage.used >= usage.limit
                    ? "critical"
                    : usage.used >= usage.limit * 0.8
                    ? "warning"
                    : "success"
                }
              >
                {planName === "free"
                  ? "Free Plan"
                  : planName === "starter"
                  ? "Starter Plan"
                  : planName}
              </Badge>
            </InlineStack>
          </Card>
        )}

        {/* Stats Cards */}
        <InlineGrid columns={{ xs: 1, sm: 2, md: 4 }} gap="400">
          <Card>
            <BlockStack gap="200">
              <InlineStack align="space-between" blockAlign="center">
                <Text as="span" variant="bodySm" tone="subdued">
                  Active Pre-Order Products
                </Text>
                <Icon source={ProductIcon} tone="base" />
              </InlineStack>
              <Text as="p" variant="headingXl" fontWeight="bold">
                {stats.activePreOrderProducts}
              </Text>
              <Text as="span" variant="bodySm" tone="subdued">
                of {stats.totalPreOrderProducts} total
              </Text>
            </BlockStack>
          </Card>

          <Card>
            <BlockStack gap="200">
              <InlineStack align="space-between" blockAlign="center">
                <Text as="span" variant="bodySm" tone="subdued">
                  Total Pre-Orders
                </Text>
                <Icon source={OrderIcon} tone="base" />
              </InlineStack>
              <Text as="p" variant="headingXl" fontWeight="bold">
                {stats.totalPreOrders}
              </Text>
              <InlineStack gap="200">
                <Badge tone="attention">{stats.pendingPreOrders} pending</Badge>
              </InlineStack>
            </BlockStack>
          </Card>

          <Card>
            <BlockStack gap="200">
              <InlineStack align="space-between" blockAlign="center">
                <Text as="span" variant="bodySm" tone="subdued">
                  Pre-Order Revenue
                </Text>
                <Icon source={CashDollarIcon} tone="base" />
              </InlineStack>
              <Text as="p" variant="headingXl" fontWeight="bold">
                {formatCurrency(stats.totalRevenue, stats.currency)}
              </Text>
              <Text as="span" variant="bodySm" tone="subdued">
                lifetime revenue
              </Text>
            </BlockStack>
          </Card>

          <Card>
            <BlockStack gap="200">
              <InlineStack align="space-between" blockAlign="center">
                <Text as="span" variant="bodySm" tone="subdued">
                  Fulfillment
                </Text>
                <Icon source={CheckCircleIcon} tone="base" />
              </InlineStack>
              <Text as="p" variant="headingXl" fontWeight="bold">
                {stats.shippedPreOrders}
              </Text>
              <InlineStack gap="200">
                <Text as="span" variant="bodySm" tone="subdued">
                  shipped
                </Text>
                {stats.cancelledPreOrders > 0 && (
                  <Badge tone="critical">
                    {stats.cancelledPreOrders} cancelled
                  </Badge>
                )}
              </InlineStack>
            </BlockStack>
          </Card>
        </InlineGrid>

        {/* Main Content */}
        <Layout>
          {/* Recent Pre-Orders */}
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <InlineStack align="space-between" blockAlign="center">
                  <Text as="h2" variant="headingMd">
                    Recent Pre-Orders
                  </Text>
                  {hasData && (
                    <a
                      href="/app/pre-orders"
                      style={{
                        color: "var(--p-color-text-link)",
                        textDecoration: "none",
                        fontSize: "13px",
                      }}
                    >
                      View all →
                    </a>
                  )}
                </InlineStack>

                {!hasData ? (
                  <EmptyState
                    heading="No pre-orders yet"
                    image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                  >
                    <p>
                      Once you enable pre-orders on products and customers start
                      ordering, they'll appear here.
                    </p>
                  </EmptyState>
                ) : (
                  <Bleed marginInline="400">
                    <Box padding="0">
                      <table
                        style={{
                          width: "100%",
                          borderCollapse: "collapse",
                          fontSize: "13px",
                        }}
                      >
                        <thead>
                          <tr
                            style={{
                              borderBottom:
                                "1px solid var(--p-color-border-subdued)",
                            }}
                          >
                            <th
                              style={{
                                textAlign: "left",
                                padding: "8px 16px",
                                fontWeight: 500,
                                color: "var(--p-color-text-subdued)",
                              }}
                            >
                              Order
                            </th>
                            <th
                              style={{
                                textAlign: "left",
                                padding: "8px 16px",
                                fontWeight: 500,
                                color: "var(--p-color-text-subdued)",
                              }}
                            >
                              Customer
                            </th>
                            <th
                              style={{
                                textAlign: "left",
                                padding: "8px 16px",
                                fontWeight: 500,
                                color: "var(--p-color-text-subdued)",
                              }}
                            >
                              Product
                            </th>
                            <th
                              style={{
                                textAlign: "right",
                                padding: "8px 16px",
                                fontWeight: 500,
                                color: "var(--p-color-text-subdued)",
                              }}
                            >
                              Amount
                            </th>
                            <th
                              style={{
                                textAlign: "center",
                                padding: "8px 16px",
                                fontWeight: 500,
                                color: "var(--p-color-text-subdued)",
                              }}
                            >
                              Status
                            </th>
                            <th
                              style={{
                                textAlign: "right",
                                padding: "8px 16px",
                                fontWeight: 500,
                                color: "var(--p-color-text-subdued)",
                              }}
                            >
                              Date
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentOrders.map((order) => (
                            <tr
                              key={order.id}
                              style={{
                                borderBottom:
                                  "1px solid var(--p-color-border-subdued)",
                              }}
                            >
                              <td
                                style={{
                                  padding: "10px 16px",
                                  fontWeight: 600,
                                }}
                              >
                                {order.orderName}
                              </td>
                              <td style={{ padding: "10px 16px" }}>
                                {order.customerName || order.customerEmail || "—"}
                              </td>
                              <td
                                style={{
                                  padding: "10px 16px",
                                  maxWidth: "200px",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {order.productTitle}
                              </td>
                              <td
                                style={{
                                  padding: "10px 16px",
                                  textAlign: "right",
                                  fontWeight: 500,
                                }}
                              >
                                {formatCurrency(order.totalPrice)}
                              </td>
                              <td
                                style={{
                                  padding: "10px 16px",
                                  textAlign: "center",
                                }}
                              >
                                {getStatusBadge(order.status)}
                              </td>
                              <td
                                style={{
                                  padding: "10px 16px",
                                  textAlign: "right",
                                  color: "var(--p-color-text-subdued)",
                                }}
                              >
                                {formatDate(order.orderCreatedAt)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </Box>
                  </Bleed>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>

          {/* Sidebar: Top Products */}
          <Layout.Section variant="oneThird">
            <BlockStack gap="400">
              <Card>
                <BlockStack gap="400">
                  <Text as="h2" variant="headingMd">
                    Top Pre-Order Products
                  </Text>
                  {topProducts.length === 0 ? (
                    <Text as="p" variant="bodySm" tone="subdued">
                      No data yet. Enable pre-orders on products to see which
                      ones perform best.
                    </Text>
                  ) : (
                    <BlockStack gap="300">
                      {topProducts.map((product, index) => (
                        <div key={index}>
                          <InlineStack
                            align="space-between"
                            blockAlign="center"
                          >
                            <InlineStack gap="200" blockAlign="center">
                              {product.imageUrl ? (
                                <img
                                  src={product.imageUrl}
                                  alt={product.productTitle}
                                  style={{
                                    width: 36,
                                    height: 36,
                                    borderRadius: 6,
                                    objectFit: "cover",
                                  }}
                                />
                              ) : (
                                <div
                                  style={{
                                    width: 36,
                                    height: 36,
                                    borderRadius: 6,
                                    background:
                                      "var(--p-color-bg-surface-secondary)",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                  }}
                                >
                                  <Icon source={ProductIcon} tone="subdued" />
                                </div>
                              )}
                              <BlockStack gap="050">
                                <Text
                                  as="span"
                                  variant="bodySm"
                                  fontWeight="semibold"
                                >
                                  {product.productTitle.length > 20
                                    ? product.productTitle.substring(0, 20) +
                                      "…"
                                    : product.productTitle}
                                </Text>
                                <Text
                                  as="span"
                                  variant="bodySm"
                                  tone="subdued"
                                >
                                  {product.preOrderCount} orders
                                </Text>
                              </BlockStack>
                            </InlineStack>
                            <Text
                              as="span"
                              variant="bodySm"
                              fontWeight="semibold"
                            >
                              {formatCurrency(product.revenue)}
                            </Text>
                          </InlineStack>
                          {index < topProducts.length - 1 && <Divider />}
                        </div>
                      ))}
                    </BlockStack>
                  )}
                </BlockStack>
              </Card>

              <Card>
                <BlockStack gap="200">
                  <Text as="h2" variant="headingMd">
                    Quick Actions
                  </Text>
                  <BlockStack gap="200">
                    <a
                      href="/app/products"
                      style={{
                        display: "block",
                        padding: "10px 12px",
                        borderRadius: 8,
                        background: "var(--p-color-bg-surface-secondary)",
                        textDecoration: "none",
                        color: "inherit",
                        fontSize: "13px",
                      }}
                    >
                      <InlineStack gap="200" blockAlign="center">
                        <Icon source={ProductIcon} tone="base" />
                        <Text as="span" variant="bodySm">
                          Manage Products
                        </Text>
                      </InlineStack>
                    </a>
                    <a
                      href="/app/pre-orders"
                      style={{
                        display: "block",
                        padding: "10px 12px",
                        borderRadius: 8,
                        background: "var(--p-color-bg-surface-secondary)",
                        textDecoration: "none",
                        color: "inherit",
                        fontSize: "13px",
                      }}
                    >
                      <InlineStack gap="200" blockAlign="center">
                        <Icon source={OrderIcon} tone="base" />
                        <Text as="span" variant="bodySm">
                          View Pre-Orders
                        </Text>
                      </InlineStack>
                    </a>
                  </BlockStack>
                </BlockStack>
              </Card>
            </BlockStack>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}
