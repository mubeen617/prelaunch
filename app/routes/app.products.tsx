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
  Thumbnail,
  Icon,
  EmptyState,
  Banner,
  Modal,
  FormLayout,
  Select,
  Spinner,
  Box,
  Divider,
  Checkbox,
  InlineGrid,
} from "@shopify/polaris";
import {
  SearchIcon,
  ImageIcon,
  FilterIcon,
} from "@shopify/polaris-icons";
import { TitleBar } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { getOrCreateShop } from "../lib/shop.server";
import { getProducts } from "../services/shopify-api.server";
import { PreOrderService } from "../services/preorder.server";
import { enablePreOrderSchema } from "../lib/validators.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);

  const shop = await getOrCreateShop(session);
  const url = new URL(request.url);
  const searchQuery = url.searchParams.get("q") || "";
  const after = url.searchParams.get("after") || undefined;

  // Fetch products from Shopify
  const productsResponse = await getProducts(admin, {
    first: 50,
    after,
    query: searchQuery || undefined,
  });

  // Get our pre-order data
  const preOrderProducts = await PreOrderService.getAll(shop.id);
  const preOrderMap = new Map(
    preOrderProducts.map((p) => [p.shopifyProductId, p])
  );

  // Merge Shopify products with our pre-order data
  const products = productsResponse.products.map((product) => {
    const preOrder = preOrderMap.get(product.id);
    return {
      ...product,
      preOrder: preOrder
        ? {
            id: preOrder.id,
            isEnabled: preOrder.isEnabled,
            buttonText: preOrder.buttonText,
            message: preOrder.message,
            expectedShipDate: preOrder.expectedShipDate?.toISOString().split("T")[0] || null,
            maxQuantity: preOrder.maxQuantity,
            currentCount: preOrder.currentCount,
          }
        : null,
    };
  });

  return json({
    products,
    pageInfo: productsResponse.pageInfo,
    searchQuery,
    shopId: shop.id,
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const shop = await getOrCreateShop(session);
  const formData = await request.formData();
  const intent = formData.get("intent") as string;

  if (intent === "enable") {
    const rawData = {
      shopifyProductId: formData.get("shopifyProductId") as string,
      productTitle: formData.get("productTitle") as string,
      productHandle: formData.get("productHandle") as string,
      imageUrl: (formData.get("imageUrl") as string) || null,
      buttonText: (formData.get("buttonText") as string) || "Pre-Order Now",
      message: (formData.get("message") as string) || null,
      expectedShipDate: (formData.get("expectedShipDate") as string) || null,
      maxQuantity: formData.get("maxQuantity")
        ? Number(formData.get("maxQuantity"))
        : null,
    };

    const result = await PreOrderService.enable(
      { ...rawData, shopId: shop.id },
      admin
    );

    return json(result);
  }

  if (intent === "disable") {
    const shopifyProductId = formData.get("shopifyProductId") as string;
    const result = await PreOrderService.disable(shop.id, shopifyProductId, admin);
    return json(result);
  }

  if (intent === "bulk-enable") {
    const productDataJson = formData.get("productData") as string;
    const products = JSON.parse(productDataJson);
    const config = {
      buttonText: (formData.get("buttonText") as string) || "Pre-Order Now",
      message: (formData.get("message") as string) || null,
      expectedShipDate: (formData.get("expectedShipDate") as string) || null,
      maxQuantity: formData.get("maxQuantity")
        ? Number(formData.get("maxQuantity"))
        : null,
    };

    const result = await PreOrderService.bulkEnable(
      shop.id,
      products,
      config,
      admin
    );
    return json(result);
  }

  if (intent === "bulk-disable") {
    const productIdsJson = formData.get("productIds") as string;
    const productIds = JSON.parse(productIdsJson);
    const result = await PreOrderService.bulkDisable(shop.id, productIds, admin);
    return json(result);
  }

  return json({ success: false, error: "Unknown action" });
};

export default function ProductsPage() {
  const { products, pageInfo, searchQuery } = useLoaderData<typeof loader>();
  const submit = useSubmit();
  const navigation = useNavigation();
  const isLoading = navigation.state !== "idle";

  // Search
  const [search, setSearch] = useState(searchQuery);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<(typeof products)[0] | null>(null);
  const [buttonText, setButtonText] = useState("Pre-Order Now");
  const [message, setMessage] = useState("");
  const [shipDate, setShipDate] = useState("");
  const [maxQuantity, setMaxQuantity] = useState("");

  // Confirm disable modal
  const [confirmDisableOpen, setConfirmDisableOpen] = useState(false);
  const [productToDisable, setProductToDisable] = useState<(typeof products)[0] | null>(null);

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkAction, setBulkAction] = useState<"enable" | "disable">("enable");

  const handleSearch = useCallback(() => {
    const formData = new FormData();
    if (search) {
      window.location.href = `/app/products?q=${encodeURIComponent(search)}`;
    } else {
      window.location.href = `/app/products`;
    }
  }, [search]);

  const openEnableModal = useCallback(
    (product: (typeof products)[0]) => {
      setSelectedProduct(product);
      if (product.preOrder) {
        setButtonText(product.preOrder.buttonText);
        setMessage(product.preOrder.message || "");
        setShipDate(product.preOrder.expectedShipDate || "");
        setMaxQuantity(product.preOrder.maxQuantity?.toString() || "");
      } else {
        setButtonText("Pre-Order Now");
        setMessage("");
        setShipDate("");
        setMaxQuantity("");
      }
      setModalOpen(true);
    },
    []
  );

  const handleEnable = useCallback(() => {
    if (!selectedProduct) return;

    const formData = new FormData();
    formData.set("intent", "enable");
    formData.set("shopifyProductId", selectedProduct.id);
    formData.set("productTitle", selectedProduct.title);
    formData.set("productHandle", selectedProduct.handle);
    formData.set("imageUrl", selectedProduct.featuredImage?.url || "");
    formData.set("buttonText", buttonText);
    formData.set("message", message);
    formData.set("expectedShipDate", shipDate);
    if (maxQuantity) formData.set("maxQuantity", maxQuantity);

    submit(formData, { method: "post" });
    setModalOpen(false);
  }, [selectedProduct, buttonText, message, shipDate, maxQuantity, submit]);

  const handleDisable = useCallback(() => {
    if (!productToDisable) return;

    const formData = new FormData();
    formData.set("intent", "disable");
    formData.set("shopifyProductId", productToDisable.id);

    submit(formData, { method: "post" });
    setConfirmDisableOpen(false);
  }, [productToDisable, submit]);

  const toggleSelect = useCallback(
    (productId: string) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(productId)) {
          next.delete(productId);
        } else {
          next.add(productId);
        }
        return next;
      });
    },
    []
  );

  const selectAll = useCallback(() => {
    if (selectedIds.size === products.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(products.map((p) => p.id)));
    }
  }, [products, selectedIds.size]);

  const handleBulkAction = useCallback(
    (action: "enable" | "disable") => {
      if (action === "enable") {
        setBulkAction("enable");
        setButtonText("Pre-Order Now");
        setMessage("");
        setShipDate("");
        setMaxQuantity("");
        setBulkModalOpen(true);
      } else {
        const formData = new FormData();
        formData.set("intent", "bulk-disable");
        formData.set("productIds", JSON.stringify(Array.from(selectedIds)));
        submit(formData, { method: "post" });
        setSelectedIds(new Set());
      }
    },
    [selectedIds, submit]
  );

  const handleBulkEnable = useCallback(() => {
    const selectedProducts = products
      .filter((p) => selectedIds.has(p.id))
      .map((p) => ({
        shopifyProductId: p.id,
        productTitle: p.title,
        productHandle: p.handle,
        imageUrl: p.featuredImage?.url || null,
      }));

    const formData = new FormData();
    formData.set("intent", "bulk-enable");
    formData.set("productData", JSON.stringify(selectedProducts));
    formData.set("buttonText", buttonText);
    formData.set("message", message);
    formData.set("expectedShipDate", shipDate);
    if (maxQuantity) formData.set("maxQuantity", maxQuantity);

    submit(formData, { method: "post" });
    setBulkModalOpen(false);
    setSelectedIds(new Set());
  }, [selectedIds, products, buttonText, message, shipDate, maxQuantity, submit]);

  return (
    <Page title="Products">
      <TitleBar title="Products" />
      <BlockStack gap="400">
        {/* Search and Filters */}
        <Card>
          <InlineStack gap="200" blockAlign="center">
            <div style={{ flex: 1 }}>
              <TextField
                label=""
                labelHidden
                value={search}
                onChange={setSearch}
                placeholder="Search products..."
                prefix={<Icon source={SearchIcon} />}
                autoComplete="off"
                onBlur={handleSearch}
                clearButton
                onClearButtonClick={() => {
                  setSearch("");
                  window.location.href = "/app/products";
                }}
              />
            </div>
            <Button onClick={handleSearch} disabled={isLoading}>
              Search
            </Button>
          </InlineStack>
        </Card>

        {/* Bulk Actions Bar */}
        {selectedIds.size > 0 && (
          <Banner tone="info" onDismiss={() => setSelectedIds(new Set())}>
            <InlineStack gap="200" blockAlign="center">
              <Text as="span" variant="bodySm" fontWeight="semibold">
                {selectedIds.size} product{selectedIds.size > 1 ? "s" : ""}{" "}
                selected
              </Text>
              <Button
                size="slim"
                onClick={() => handleBulkAction("enable")}
              >
                Bulk Enable Pre-Order
              </Button>
              <Button
                size="slim"
                tone="critical"
                onClick={() => handleBulkAction("disable")}
              >
                Bulk Disable
              </Button>
            </InlineStack>
          </Banner>
        )}

        {/* Product List */}
        <Card padding="0">
          {products.length === 0 ? (
            <Box padding="400">
              <EmptyState
                heading="No products found"
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>
                  {searchQuery
                    ? "Try a different search term"
                    : "Add products to your Shopify store to get started"}
                </p>
              </EmptyState>
            </Box>
          ) : (
            <BlockStack gap="0">
              {/* Header Row */}
              <Box
                padding="300"
                paddingInlineStart="400"
                paddingInlineEnd="400"
                background="bg-surface-secondary"
              >
                <InlineStack align="space-between" blockAlign="center">
                  <InlineStack gap="300" blockAlign="center">
                    <Checkbox
                      label=""
                      labelHidden
                      checked={
                        selectedIds.size === products.length && products.length > 0
                          ? true
                          : selectedIds.size > 0
                          ? "indeterminate"
                          : false
                      }
                      onChange={selectAll}
                    />
                    <Text
                      as="span"
                      variant="bodySm"
                      fontWeight="semibold"
                      tone="subdued"
                    >
                      Product
                    </Text>
                  </InlineStack>
                  <InlineStack gap="800">
                    <Text
                      as="span"
                      variant="bodySm"
                      fontWeight="semibold"
                      tone="subdued"
                    >
                      Status
                    </Text>
                    <Text
                      as="span"
                      variant="bodySm"
                      fontWeight="semibold"
                      tone="subdued"
                    >
                      Inventory
                    </Text>
                    <div style={{ width: 140 }}>
                      <Text
                        as="span"
                        variant="bodySm"
                        fontWeight="semibold"
                        tone="subdued"
                      >
                        Actions
                      </Text>
                    </div>
                  </InlineStack>
                </InlineStack>
              </Box>

              <Divider />

              {/* Product Rows */}
              {products.map((product, index) => {
                const firstVariant = product.variants.edges[0]?.node;
                const price = firstVariant?.price || "0.00";
                const isPreOrder = product.preOrder?.isEnabled;

                return (
                  <div key={product.id}>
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
                        {/* Product Info */}
                        <InlineStack gap="300" blockAlign="center">
                          <Checkbox
                            label=""
                            labelHidden
                            checked={selectedIds.has(product.id)}
                            onChange={() => toggleSelect(product.id)}
                          />
                          {product.featuredImage ? (
                            <Thumbnail
                              source={product.featuredImage.url}
                              alt={product.title}
                              size="small"
                            />
                          ) : (
                            <Thumbnail
                              source={ImageIcon}
                              alt=""
                              size="small"
                            />
                          )}
                          <BlockStack gap="050">
                            <Text
                              as="span"
                              variant="bodyMd"
                              fontWeight="semibold"
                            >
                              {product.title}
                            </Text>
                            <Text
                              as="span"
                              variant="bodySm"
                              tone="subdued"
                            >
                              ${price} ·{" "}
                              {product.variants.edges.length} variant
                              {product.variants.edges.length !== 1 ? "s" : ""}
                            </Text>
                          </BlockStack>
                        </InlineStack>

                        {/* Status, Inventory, Actions */}
                        <InlineStack gap="800" blockAlign="center">
                          <div style={{ minWidth: 80 }}>
                            {isPreOrder ? (
                              <Badge tone="success">Pre-Order</Badge>
                            ) : (
                              <Badge tone="new">Standard</Badge>
                            )}
                          </div>
                          <div style={{ minWidth: 60, textAlign: "center" }}>
                            <Text as="span" variant="bodySm">
                              {product.totalInventory}
                            </Text>
                          </div>
                          <div style={{ width: 140 }}>
                            <InlineStack gap="200">
                              {isPreOrder ? (
                                <>
                                  <Button
                                    size="slim"
                                    onClick={() => openEnableModal(product)}
                                  >
                                    Edit
                                  </Button>
                                  <Button
                                    size="slim"
                                    tone="critical"
                                    variant="plain"
                                    onClick={() => {
                                      setProductToDisable(product);
                                      setConfirmDisableOpen(true);
                                    }}
                                  >
                                    Disable
                                  </Button>
                                </>
                              ) : (
                                <Button
                                  size="slim"
                                  variant="primary"
                                  onClick={() => openEnableModal(product)}
                                >
                                  Enable Pre-Order
                                </Button>
                              )}
                            </InlineStack>
                          </div>
                        </InlineStack>
                      </InlineStack>
                    </Box>
                    {index < products.length - 1 && <Divider />}
                  </div>
                );
              })}

              {/* Pagination */}
              {(pageInfo.hasNextPage || pageInfo.hasPreviousPage) && (
                <>
                  <Divider />
                  <Box padding="300">
                    <InlineStack align="center" gap="200">
                      {pageInfo.hasPreviousPage && (
                        <Button
                          onClick={() =>
                            (window.location.href = `/app/products`)
                          }
                        >
                          ← Previous
                        </Button>
                      )}
                      {pageInfo.hasNextPage && (
                        <Button
                          onClick={() =>
                            (window.location.href = `/app/products?after=${pageInfo.endCursor}`)
                          }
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

        {/* Enable Pre-Order Modal */}
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={
            selectedProduct?.preOrder?.isEnabled
              ? `Edit Pre-Order: ${selectedProduct?.title}`
              : `Enable Pre-Order: ${selectedProduct?.title}`
          }
          primaryAction={{
            content: selectedProduct?.preOrder?.isEnabled ? "Save Changes" : "Enable Pre-Order",
            onAction: handleEnable,
            loading: isLoading,
          }}
          secondaryActions={[
            {
              content: "Cancel",
              onAction: () => setModalOpen(false),
            },
          ]}
        >
          <Modal.Section>
            <FormLayout>
              <TextField
                label="Button Text"
                value={buttonText}
                onChange={setButtonText}
                placeholder="Pre-Order Now"
                helpText="This text appears on the pre-order button (max 50 chars)"
                maxLength={50}
                showCharacterCount
                autoComplete="off"
              />

              <TextField
                label="Expected Ship Date"
                type="date"
                value={shipDate}
                onChange={setShipDate}
                helpText="When do you expect to ship this product?"
                autoComplete="off"
              />

              <TextField
                label="Max Pre-Order Quantity"
                type="number"
                value={maxQuantity}
                onChange={setMaxQuantity}
                placeholder="Unlimited"
                helpText="Maximum number of pre-orders to accept (leave blank for unlimited)"
                autoComplete="off"
              />

              <TextField
                label="Pre-Order Message (Optional)"
                value={message}
                onChange={setMessage}
                placeholder="e.g., Expected to ship in 2-3 weeks"
                helpText="Additional message shown below the pre-order button"
                multiline={2}
                maxLength={200}
                showCharacterCount
                autoComplete="off"
              />

              {/* Preview */}
              <Box
                padding="400"
                background="bg-surface-secondary"
                borderRadius="200"
                borderWidth="025"
                borderColor="border"
              >
                <BlockStack gap="200" inlineAlign="center">
                  <Text as="span" variant="bodySm" tone="subdued">
                    Preview
                  </Text>
                  <div
                    style={{
                      background: "#000",
                      color: "#fff",
                      padding: "12px 32px",
                      borderRadius: 8,
                      fontWeight: 600,
                      fontSize: 14,
                      textAlign: "center",
                      cursor: "pointer",
                    }}
                  >
                    {buttonText || "Pre-Order Now"}
                  </div>
                  {shipDate && (
                    <Text as="span" variant="bodySm" tone="subdued">
                      Ships on{" "}
                      {new Date(shipDate + "T00:00:00").toLocaleDateString("en-US", {
                        month: "long",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </Text>
                  )}
                  {message && (
                    <Text as="span" variant="bodySm" tone="subdued">
                      {message}
                    </Text>
                  )}
                </BlockStack>
              </Box>
            </FormLayout>
          </Modal.Section>
        </Modal>

        {/* Confirm Disable Modal */}
        <Modal
          open={confirmDisableOpen}
          onClose={() => setConfirmDisableOpen(false)}
          title="Disable Pre-Order"
          primaryAction={{
            content: "Disable Pre-Order",
            onAction: handleDisable,
            destructive: true,
            loading: isLoading,
          }}
          secondaryActions={[
            {
              content: "Cancel",
              onAction: () => setConfirmDisableOpen(false),
            },
          ]}
        >
          <Modal.Section>
            <BlockStack gap="200">
              <Text as="p" variant="bodyMd">
                Are you sure you want to disable pre-orders for{" "}
                <strong>{productToDisable?.title}</strong>?
              </Text>
              <Text as="p" variant="bodySm" tone="subdued">
                The pre-order button will be removed from the storefront. Existing
                pre-orders will not be affected.
              </Text>
            </BlockStack>
          </Modal.Section>
        </Modal>

        {/* Bulk Enable Modal */}
        <Modal
          open={bulkModalOpen}
          onClose={() => setBulkModalOpen(false)}
          title={`Bulk Enable Pre-Order (${selectedIds.size} products)`}
          primaryAction={{
            content: "Enable All",
            onAction: handleBulkEnable,
            loading: isLoading,
          }}
          secondaryActions={[
            {
              content: "Cancel",
              onAction: () => setBulkModalOpen(false),
            },
          ]}
        >
          <Modal.Section>
            <FormLayout>
              <TextField
                label="Button Text"
                value={buttonText}
                onChange={setButtonText}
                placeholder="Pre-Order Now"
                maxLength={50}
                showCharacterCount
                autoComplete="off"
              />
              <TextField
                label="Expected Ship Date"
                type="date"
                value={shipDate}
                onChange={setShipDate}
                autoComplete="off"
              />
              <TextField
                label="Max Pre-Order Quantity"
                type="number"
                value={maxQuantity}
                onChange={setMaxQuantity}
                placeholder="Unlimited"
                autoComplete="off"
              />
              <TextField
                label="Pre-Order Message"
                value={message}
                onChange={setMessage}
                multiline={2}
                maxLength={200}
                showCharacterCount
                autoComplete="off"
              />
            </FormLayout>
          </Modal.Section>
        </Modal>
      </BlockStack>
    </Page>
  );
}
