import prisma from "../db.server";
import type { AdminApiContext } from "@shopify/shopify-app-remix/server";
import {
  updateProductMetafields,
  clearProductMetafields,
  setVariantInventoryPolicy,
  getProduct,
  type PreOrderMetafields,
} from "./shopify-api.server";

// ===== Types =====

export interface EnablePreOrderInput {
  shopId: string;
  shopifyProductId: string;
  shopifyVariantId?: string | null;
  productTitle: string;
  variantTitle?: string | null;
  imageUrl?: string | null;
  productHandle: string;
  buttonText?: string;
  message?: string | null;
  expectedShipDate?: string | null;
  maxQuantity?: number | null;
}

export interface PreOrderProductWithCount {
  id: string;
  shopifyProductId: string;
  shopifyVariantId: string | null;
  productTitle: string;
  variantTitle: string | null;
  imageUrl: string | null;
  productHandle: string;
  isEnabled: boolean;
  buttonText: string;
  message: string | null;
  expectedShipDate: Date | null;
  maxQuantity: number | null;
  currentCount: number;
  enabledAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

// ===== Service =====

export const PreOrderService = {
  /**
   * Enable pre-order on a product
   */
  async enable(
    input: EnablePreOrderInput,
    admin: AdminApiContext
  ): Promise<{ success: boolean; product?: PreOrderProductWithCount; error?: string }> {
    try {
      // Validate
      if (input.maxQuantity !== null && input.maxQuantity !== undefined && input.maxQuantity < 1) {
        return { success: false, error: "Max quantity must be at least 1" };
      }

      const buttonText = input.buttonText || "Pre-Order Now";
      const shipDate = input.expectedShipDate ? new Date(input.expectedShipDate) : null;

      // Upsert to database
      const product = await prisma.preOrderProduct.upsert({
        where: {
          shopId_shopifyProductId_shopifyVariantId: {
            shopId: input.shopId,
            shopifyProductId: input.shopifyProductId,
            shopifyVariantId: input.shopifyVariantId ?? "",
          },
        },
        update: {
          isEnabled: true,
          buttonText,
          message: input.message || null,
          expectedShipDate: shipDate,
          maxQuantity: input.maxQuantity || null,
          productTitle: input.productTitle,
          variantTitle: input.variantTitle || null,
          imageUrl: input.imageUrl || null,
          productHandle: input.productHandle,
          enabledAt: new Date(),
          disabledAt: null,
        },
        create: {
          shopId: input.shopId,
          shopifyProductId: input.shopifyProductId,
          shopifyVariantId: input.shopifyVariantId || null,
          productTitle: input.productTitle,
          variantTitle: input.variantTitle || null,
          imageUrl: input.imageUrl || null,
          productHandle: input.productHandle,
          isEnabled: true,
          buttonText,
          message: input.message || null,
          expectedShipDate: shipDate,
          maxQuantity: input.maxQuantity || null,
        },
      });

      // Update Shopify metafields
      const metafields: PreOrderMetafields = {
        enabled: true,
        buttonText,
        shipDate: input.expectedShipDate || null,
        maxQuantity: input.maxQuantity || null,
        message: input.message || null,
      };

      await updateProductMetafields(admin, input.shopifyProductId, metafields);

      // Set inventory policy to CONTINUE so product can be purchased at 0 stock
      try {
        const productData = await getProduct(admin, input.shopifyProductId);
        for (const edge of productData.variants.edges) {
          if (edge.node.inventoryPolicy !== "CONTINUE") {
            await setVariantInventoryPolicy(admin, edge.node.id, "CONTINUE");
          }
        }
      } catch {
        // Non-fatal: pre-order still works, just won't override inventory policy
      }

      return { success: true, product };
    } catch (error) {
      console.error("Error enabling pre-order:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to enable pre-order",
      };
    }
  },

  /**
   * Disable pre-order on a product
   */
  async disable(
    shopId: string,
    shopifyProductId: string,
    admin: AdminApiContext
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await prisma.preOrderProduct.updateMany({
        where: {
          shopId,
          shopifyProductId,
        },
        data: {
          isEnabled: false,
          disabledAt: new Date(),
        },
      });

      // Clear metafields on Shopify
      await clearProductMetafields(admin, shopifyProductId);

      return { success: true };
    } catch (error) {
      console.error("Error disabling pre-order:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to disable pre-order",
      };
    }
  },

  /**
   * Update pre-order settings on a product
   */
  async update(
    shopId: string,
    shopifyProductId: string,
    updates: Partial<EnablePreOrderInput>,
    admin: AdminApiContext
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const existing = await prisma.preOrderProduct.findFirst({
        where: { shopId, shopifyProductId },
      });

      if (!existing) {
        return { success: false, error: "Pre-order product not found" };
      }

      const shipDate = updates.expectedShipDate
        ? new Date(updates.expectedShipDate)
        : existing.expectedShipDate;

      await prisma.preOrderProduct.update({
        where: { id: existing.id },
        data: {
          buttonText: updates.buttonText || existing.buttonText,
          message: updates.message !== undefined ? updates.message : existing.message,
          expectedShipDate: shipDate,
          maxQuantity: updates.maxQuantity !== undefined ? updates.maxQuantity : existing.maxQuantity,
        },
      });

      // Update metafields
      const metafields: PreOrderMetafields = {
        enabled: true,
        buttonText: updates.buttonText || existing.buttonText,
        shipDate: updates.expectedShipDate || (existing.expectedShipDate?.toISOString().split("T")[0] ?? null),
        maxQuantity: updates.maxQuantity !== undefined ? updates.maxQuantity : existing.maxQuantity,
        message: updates.message !== undefined ? updates.message : existing.message,
      };

      await updateProductMetafields(admin, shopifyProductId, metafields);

      return { success: true };
    } catch (error) {
      console.error("Error updating pre-order:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Failed to update pre-order",
      };
    }
  },

  /**
   * Get pre-order config for a product
   */
  async getByProduct(
    shopId: string,
    shopifyProductId: string
  ): Promise<PreOrderProductWithCount | null> {
    return prisma.preOrderProduct.findFirst({
      where: { shopId, shopifyProductId },
    });
  },

  /**
   * Get all pre-order products for a shop
   */
  async getAll(
    shopId: string,
    filters?: { isEnabled?: boolean }
  ): Promise<PreOrderProductWithCount[]> {
    return prisma.preOrderProduct.findMany({
      where: {
        shopId,
        ...(filters?.isEnabled !== undefined ? { isEnabled: filters.isEnabled } : {}),
      },
      orderBy: { createdAt: "desc" },
    });
  },

  /**
   * Bulk enable pre-orders
   */
  async bulkEnable(
    shopId: string,
    products: Array<{
      shopifyProductId: string;
      productTitle: string;
      productHandle: string;
      imageUrl?: string | null;
    }>,
    config: {
      buttonText?: string;
      message?: string | null;
      expectedShipDate?: string | null;
      maxQuantity?: number | null;
    },
    admin: AdminApiContext
  ): Promise<{ success: boolean; count: number; errors: string[] }> {
    const errors: string[] = [];
    let count = 0;

    for (const product of products) {
      const result = await this.enable(
        {
          shopId,
          shopifyProductId: product.shopifyProductId,
          productTitle: product.productTitle,
          productHandle: product.productHandle,
          imageUrl: product.imageUrl,
          ...config,
        },
        admin
      );

      if (result.success) {
        count++;
      } else {
        errors.push(`${product.productTitle}: ${result.error}`);
      }
    }

    return { success: errors.length === 0, count, errors };
  },

  /**
   * Bulk disable pre-orders
   */
  async bulkDisable(
    shopId: string,
    shopifyProductIds: string[],
    admin: AdminApiContext
  ): Promise<{ success: boolean; count: number; errors: string[] }> {
    const errors: string[] = [];
    let count = 0;

    for (const productId of shopifyProductIds) {
      const result = await this.disable(shopId, productId, admin);
      if (result.success) {
        count++;
      } else {
        errors.push(`${productId}: ${result.error}`);
      }
    }

    return { success: errors.length === 0, count, errors };
  },
};
