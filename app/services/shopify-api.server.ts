import type { AdminApiContext } from "@shopify/shopify-app-remix/server";

// ===== GraphQL Queries =====

const GET_PRODUCTS = `#graphql
  query getProducts($first: Int!, $after: String, $query: String) {
    products(first: $first, after: $after, query: $query) {
      edges {
        node {
          id
          title
          handle
          status
          description
          totalInventory
          featuredImage {
            url
            altText
          }
          variants(first: 10) {
            edges {
              node {
                id
                title
                price
                inventoryQuantity
                inventoryPolicy
              }
            }
          }
          metafield(namespace: "prelaunch", key: "enabled") {
            value
          }
        }
        cursor
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        endCursor
        startCursor
      }
    }
  }
`;

const GET_PRODUCT = `#graphql
  query getProduct($id: ID!) {
    product(id: $id) {
      id
      title
      handle
      status
      description
      totalInventory
      featuredImage {
        url
        altText
      }
      variants(first: 100) {
        edges {
          node {
            id
            title
            price
            inventoryQuantity
            inventoryPolicy
          }
        }
      }
      metafields(first: 10, namespace: "prelaunch") {
        edges {
          node {
            id
            key
            value
            type
          }
        }
      }
    }
  }
`;

const UPDATE_PRODUCT_METAFIELDS = `#graphql
  mutation updateProductMetafield($input: ProductInput!) {
    productUpdate(input: $input) {
      product {
        id
        metafield(namespace: "prelaunch", key: "enabled") {
          value
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const UPDATE_ORDER = `#graphql
  mutation orderUpdate($input: OrderInput!) {
    orderUpdate(input: $input) {
      order {
        id
        tags
        note
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const UPDATE_VARIANT_INVENTORY_POLICY = `#graphql
  mutation productVariantUpdate($input: ProductVariantInput!) {
    productVariantUpdate(input: $input) {
      productVariant {
        id
        inventoryPolicy
      }
      userErrors {
        field
        message
      }
    }
  }
`;

// ===== Types =====

export interface ShopifyProduct {
  id: string;
  title: string;
  handle: string;
  status: string;
  description: string;
  totalInventory: number;
  featuredImage: {
    url: string;
    altText: string | null;
  } | null;
  variants: {
    edges: Array<{
      node: {
        id: string;
        title: string;
        price: string;
        inventoryQuantity: number;
        inventoryPolicy: string;
      };
    }>;
  };
  metafield: {
    value: string;
  } | null;
}

export interface ProductsResponse {
  products: ShopifyProduct[];
  pageInfo: {
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    endCursor: string | null;
    startCursor: string | null;
  };
}

export interface PreOrderMetafields {
  enabled: boolean;
  buttonText: string;
  shipDate: string | null;
  maxQuantity: number | null;
  message: string | null;
}

// ===== Service Functions =====

export async function getProducts(
  admin: AdminApiContext,
  options: { first?: number; after?: string; query?: string } = {}
): Promise<ProductsResponse> {
  const { first = 50, after, query } = options;

  const response = await admin.graphql(GET_PRODUCTS, {
    variables: { first, after, query },
  });

  const json = await response.json();

  if (json.data?.products) {
    return {
      products: json.data.products.edges.map(
        (edge: { node: ShopifyProduct }) => edge.node
      ),
      pageInfo: json.data.products.pageInfo,
    };
  }

  throw new Error("Failed to fetch products from Shopify");
}

export async function getProduct(
  admin: AdminApiContext,
  productId: string
): Promise<ShopifyProduct & { metafields: { edges: Array<{ node: { id: string; key: string; value: string; type: string } }> } }> {
  const response = await admin.graphql(GET_PRODUCT, {
    variables: { id: productId },
  });

  const json = await response.json();

  if (json.data?.product) {
    return json.data.product;
  }

  throw new Error(`Product ${productId} not found`);
}

export async function updateProductMetafields(
  admin: AdminApiContext,
  productId: string,
  metafields: PreOrderMetafields
): Promise<void> {
  const metafieldInputs = [
    {
      namespace: "prelaunch",
      key: "enabled",
      value: String(metafields.enabled),
      type: "boolean",
    },
    {
      namespace: "prelaunch",
      key: "button_text",
      value: metafields.buttonText,
      type: "single_line_text_field",
    },
  ];

  if (metafields.shipDate) {
    metafieldInputs.push({
      namespace: "prelaunch",
      key: "ship_date",
      value: metafields.shipDate,
      type: "date",
    });
  }

  if (metafields.maxQuantity !== null && metafields.maxQuantity !== undefined) {
    metafieldInputs.push({
      namespace: "prelaunch",
      key: "max_quantity",
      value: String(metafields.maxQuantity),
      type: "number_integer",
    });
  }

  if (metafields.message) {
    metafieldInputs.push({
      namespace: "prelaunch",
      key: "message",
      value: metafields.message,
      type: "single_line_text_field",
    });
  }

  const response = await admin.graphql(UPDATE_PRODUCT_METAFIELDS, {
    variables: {
      input: {
        id: productId,
        metafields: metafieldInputs,
      },
    },
  });

  const json = await response.json();

  if (json.data?.productUpdate?.userErrors?.length > 0) {
    const errors = json.data.productUpdate.userErrors;
    throw new Error(`Failed to update metafields: ${errors.map((e: { message: string }) => e.message).join(", ")}`);
  }
}

export async function clearProductMetafields(
  admin: AdminApiContext,
  productId: string
): Promise<void> {
  await updateProductMetafields(admin, productId, {
    enabled: false,
    buttonText: "",
    shipDate: null,
    maxQuantity: null,
    message: null,
  });
}

export async function updateOrderTags(
  admin: AdminApiContext,
  orderId: string,
  tags: string[]
): Promise<void> {
  const response = await admin.graphql(UPDATE_ORDER, {
    variables: {
      input: {
        id: orderId,
        tags,
      },
    },
  });

  const json = await response.json();

  if (json.data?.orderUpdate?.userErrors?.length > 0) {
    const errors = json.data.orderUpdate.userErrors;
    throw new Error(`Failed to update order tags: ${errors.map((e: { message: string }) => e.message).join(", ")}`);
  }
}

export async function updateOrderNote(
  admin: AdminApiContext,
  orderId: string,
  note: string
): Promise<void> {
  const response = await admin.graphql(UPDATE_ORDER, {
    variables: {
      input: {
        id: orderId,
        note,
      },
    },
  });

  const json = await response.json();

  if (json.data?.orderUpdate?.userErrors?.length > 0) {
    const errors = json.data.orderUpdate.userErrors;
    throw new Error(`Failed to update order note: ${errors.map((e: { message: string }) => e.message).join(", ")}`);
  }
}

export async function setVariantInventoryPolicy(
  admin: AdminApiContext,
  variantId: string,
  policy: "CONTINUE" | "DENY"
): Promise<void> {
  const response = await admin.graphql(UPDATE_VARIANT_INVENTORY_POLICY, {
    variables: {
      input: {
        id: variantId,
        inventoryPolicy: policy,
      },
    },
  });

  const json = await response.json();

  if (json.data?.productVariantUpdate?.userErrors?.length > 0) {
    const errors = json.data.productVariantUpdate.userErrors;
    throw new Error(`Failed to update inventory policy: ${errors.map((e: { message: string }) => e.message).join(", ")}`);
  }
}
