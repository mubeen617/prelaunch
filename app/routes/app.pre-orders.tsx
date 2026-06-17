import { useState, useCallback } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData, useSubmit, useNavigation } from "@remix-run/react";
import {
  Page,
  Card,
  Text,
  BlockStack,
  InlineStack,
  Badge,
  TextField,
  Button,
  Select,
  EmptyState,
  Box,
  Divider,
  Icon,
  Banner,
} from "@shopify/polaris";
import {
  SearchIcon,
  ExportIcon,
} from "@shopify/polaris-icons";
import { TitleBar } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { getOrCreateShop } from "../lib/shop.server";
import { AnalyticsService } from "../services/analytics.server";
import prisma from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = await getOrCreateShop(session);

  const url = new URL(request.url);
  const status = url.searchParams.get("status") || "all";
  const search = url.searchParams.get("q") || "";
  const page = parseInt(url.searchParams.get("page") || "1");

  const result = await AnalyticsService.getPreOrders(shop.id, {
    status: status !== "all" ? status : undefined,
    search: search || undefined,
    page,
    limit: 50,
  });

  return json({
    orders: result.orders.map((o) => ({
      ...o,
      totalPrice: Number(o.totalPrice),
      pricePerItem: Number(o.pricePerItem),
      orderCreatedAt: o.orderCreatedAt.toISOString(),
      expectedShipDate: o.expectedShipDate?.toISOString() || null,
      shippedAt: o.shippedAt?.toISOString() || null,
      cancelledAt: o.cancelledAt?.toISOString() || null,
      createdAt: o.createdAt.toISOString(),
      updatedAt: o.updatedAt.toISOString(),
      preOrderProduct: {
        ...o.preOrderProduct,
        expectedShipDate: o.preOrderProduct.expectedShipDate?.toISOString() || null,
      },
    })),
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
    currentStatus: status,
    searchQuery: search,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const shop = await getOrCreateShop(session);
  const formData = await request.formData();
  const intent = formData.get("intent") as string;

  if (intent === "mark-shipped") {
    const orderId = formData.get("orderId") as string;
    await prisma.preOrderOrder.update({
      where: { id: orderId, shopId: shop.id },
      data: { status: "shipped", shippedAt: new Date() },
    });
    return json({ success: true });
  }

  if (intent === "cancel") {
    const orderId = formData.get("orderId") as string;
    await prisma.preOrderOrder.update({
      where: { id: orderId, shopId: shop.id },
      data: { status: "cancelled", cancelledAt: new Date() },
    });
    return json({ success: true });
  }

  if (intent === "export") {
    // Generate CSV data
    const orders = await prisma.preOrderOrder.findMany({
      where: { shopId: shop.id },
      include: {
        preOrderProduct: { select: { productTitle: true } },
      },
      orderBy: { orderCreatedAt: "desc" },
    });

    const csvRows = [
      [
        "Order Number",
        "Order Name",
        "Customer Name",
        "Customer Email",
        "Product",
        "Quantity",
        "Price",
        "Total",
        "Status",
        "Ship Date",
        "Order Date",
      ].join(","),
      ...orders.map((o) =>
        [
          o.orderNumber,
          `"${o.orderName}"`,
          `"${o.customerName || ""}"`,
          `"${o.customerEmail || ""}"`,
          `"${o.preOrderProduct.productTitle}"`,
          o.quantity,
          o.pricePerItem,
          o.totalPrice,
          o.status,
          o.expectedShipDate?.toISOString().split("T")[0] || "",
          o.orderCreatedAt.toISOString().split("T")[0],
        ].join(",")
      ),
    ];

    return json({ success: true, csv: csvRows.join("\n") });
  }

  return json({ success: false, error: "Unknown action" });
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(amount);
}

function formatDate(dateString: string | null) {
  if (!dateString) return "—";
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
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

export default function PreOrdersPage() {
  const { orders, total, page, totalPages, currentStatus, searchQuery } =
    useLoaderData<typeof loader>();
  const submit = useSubmit();
  const navigation = useNavigation();
  const isLoading = navigation.state !== "idle";

  const [search, setSearch] = useState(searchQuery);
  const [status, setStatus] = useState(currentStatus);

  const handleFilter = useCallback(() => {
    const params = new URLSearchParams();
    if (search) params.set("q", search);
    if (status !== "all") params.set("status", status);
    window.location.href = `/app/pre-orders?${params.toString()}`;
  }, [search, status]);

  const handleAction = useCallback(
    (intent: string, orderId: string) => {
      const formData = new FormData();
      formData.set("intent", intent);
      formData.set("orderId", orderId);
      submit(formData, { method: "post" });
    },
    [submit]
  );

  const handleExport = useCallback(() => {
    const formData = new FormData();
    formData.set("intent", "export");
    submit(formData, { method: "post" });
  }, [submit]);

  const statusOptions = [
    { label: "All", value: "all" },
    { label: "Pending", value: "pending" },
    { label: "Shipped", value: "shipped" },
    { label: "Cancelled", value: "cancelled" },
  ];

  return (
    <Page title="Pre-Orders">
      <TitleBar title="Pre-Orders" />
      <BlockStack gap="400">
        {/* Filters */}
        <Card>
          <InlineStack gap="200" blockAlign="end">
            <div style={{ flex: 1 }}>
              <TextField
                label=""
                labelHidden
                value={search}
                onChange={setSearch}
                placeholder="Search by order # or customer..."
                prefix={<Icon source={SearchIcon} />}
                autoComplete="off"
                clearButton
                onClearButtonClick={() => setSearch("")}
              />
            </div>
            <div style={{ width: 140 }}>
              <Select
                label=""
                labelHidden
                options={statusOptions}
                value={status}
                onChange={(val) => {
                  setStatus(val);
                  const params = new URLSearchParams();
                  if (search) params.set("q", search);
                  if (val !== "all") params.set("status", val);
                  window.location.href = `/app/pre-orders?${params.toString()}`;
                }}
              />
            </div>
            <Button onClick={handleFilter} disabled={isLoading}>
              Filter
            </Button>
            <Button
              icon={ExportIcon}
              onClick={handleExport}
              disabled={isLoading || total === 0}
            >
              Export CSV
            </Button>
          </InlineStack>
        </Card>

        {/* Summary */}
        <InlineStack gap="200">
          <Badge>{total} total</Badge>
        </InlineStack>

        {/* Orders List */}
        <Card padding="0">
          {orders.length === 0 ? (
            <Box padding="400">
              <EmptyState
                heading="No pre-orders found"
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>
                  {searchQuery
                    ? "Try different search terms or filters"
                    : "Pre-orders will appear here when customers place them"}
                </p>
              </EmptyState>
            </Box>
          ) : (
            <BlockStack gap="0">
              {/* Header */}
              <Box
                padding="300"
                paddingInlineStart="400"
                paddingInlineEnd="400"
                background="bg-surface-secondary"
              >
                <InlineStack align="space-between" blockAlign="center">
                  <div style={{ width: "12%" }}>
                    <Text as="span" variant="bodySm" fontWeight="semibold" tone="subdued">
                      Order
                    </Text>
                  </div>
                  <div style={{ width: "18%" }}>
                    <Text as="span" variant="bodySm" fontWeight="semibold" tone="subdued">
                      Customer
                    </Text>
                  </div>
                  <div style={{ width: "22%" }}>
                    <Text as="span" variant="bodySm" fontWeight="semibold" tone="subdued">
                      Product
                    </Text>
                  </div>
                  <div style={{ width: "10%", textAlign: "right" }}>
                    <Text as="span" variant="bodySm" fontWeight="semibold" tone="subdued">
                      Amount
                    </Text>
                  </div>
                  <div style={{ width: "10%", textAlign: "center" }}>
                    <Text as="span" variant="bodySm" fontWeight="semibold" tone="subdued">
                      Status
                    </Text>
                  </div>
                  <div style={{ width: "12%", textAlign: "center" }}>
                    <Text as="span" variant="bodySm" fontWeight="semibold" tone="subdued">
                      Ship Date
                    </Text>
                  </div>
                  <div style={{ width: "16%", textAlign: "right" }}>
                    <Text as="span" variant="bodySm" fontWeight="semibold" tone="subdued">
                      Actions
                    </Text>
                  </div>
                </InlineStack>
              </Box>

              <Divider />

              {/* Rows */}
              {orders.map((order, index) => (
                <div key={order.id}>
                  <Box
                    padding="300"
                    paddingInlineStart="400"
                    paddingInlineEnd="400"
                  >
                    <InlineStack
                      align="space-between"
                      blockAlign="center"
                      wrap={false}
                    >
                      <div style={{ width: "12%" }}>
                        <BlockStack gap="050">
                          <Text as="span" variant="bodySm" fontWeight="semibold">
                            {order.orderName}
                          </Text>
                          <Text as="span" variant="bodySm" tone="subdued">
                            {formatDate(order.orderCreatedAt)}
                          </Text>
                        </BlockStack>
                      </div>
                      <div style={{ width: "18%" }}>
                        <BlockStack gap="050">
                          <Text as="span" variant="bodySm">
                            {order.customerName || "—"}
                          </Text>
                          <Text as="span" variant="bodySm" tone="subdued">
                            {order.customerEmail || ""}
                          </Text>
                        </BlockStack>
                      </div>
                      <div style={{ width: "22%" }}>
                        <Text as="span" variant="bodySm">
                          {order.preOrderProduct.productTitle}
                          {order.quantity > 1 && ` ×${order.quantity}`}
                        </Text>
                      </div>
                      <div style={{ width: "10%", textAlign: "right" }}>
                        <Text as="span" variant="bodySm" fontWeight="semibold">
                          {formatCurrency(order.totalPrice)}
                        </Text>
                      </div>
                      <div style={{ width: "10%", textAlign: "center" }}>
                        {getStatusBadge(order.status)}
                      </div>
                      <div style={{ width: "12%", textAlign: "center" }}>
                        <Text as="span" variant="bodySm">
                          {formatDate(order.expectedShipDate)}
                        </Text>
                      </div>
                      <div style={{ width: "16%", textAlign: "right" }}>
                        <InlineStack gap="100" align="end">
                          {order.status === "pending" && (
                            <>
                              <Button
                                size="slim"
                                onClick={() =>
                                  handleAction("mark-shipped", order.id)
                                }
                              >
                                Ship
                              </Button>
                              <Button
                                size="slim"
                                tone="critical"
                                variant="plain"
                                onClick={() =>
                                  handleAction("cancel", order.id)
                                }
                              >
                                Cancel
                              </Button>
                            </>
                          )}
                          {order.status === "shipped" && (
                            <Text as="span" variant="bodySm" tone="subdued">
                              {formatDate(order.shippedAt)}
                            </Text>
                          )}
                          {order.status === "cancelled" && (
                            <Text as="span" variant="bodySm" tone="subdued">
                              Cancelled
                            </Text>
                          )}
                        </InlineStack>
                      </div>
                    </InlineStack>
                  </Box>
                  {index < orders.length - 1 && <Divider />}
                </div>
              ))}

              {/* Pagination */}
              {totalPages > 1 && (
                <>
                  <Divider />
                  <Box padding="300">
                    <InlineStack align="center" gap="200">
                      <Text as="span" variant="bodySm" tone="subdued">
                        Page {page} of {totalPages}
                      </Text>
                      {page > 1 && (
                        <Button
                          size="slim"
                          onClick={() => {
                            const params = new URLSearchParams();
                            if (search) params.set("q", search);
                            if (status !== "all") params.set("status", status);
                            params.set("page", String(page - 1));
                            window.location.href = `/app/pre-orders?${params.toString()}`;
                          }}
                        >
                          ← Previous
                        </Button>
                      )}
                      {page < totalPages && (
                        <Button
                          size="slim"
                          onClick={() => {
                            const params = new URLSearchParams();
                            if (search) params.set("q", search);
                            if (status !== "all") params.set("status", status);
                            params.set("page", String(page + 1));
                            window.location.href = `/app/pre-orders?${params.toString()}`;
                          }}
                        >
                          Next →
                        </Button>
                      )}
                    </InlineStack>
                  </Box>
                </>
              )}
            </BlockStack>
          )}
        </Card>
      </BlockStack>
    </Page>
  );
}
