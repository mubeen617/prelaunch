import { z } from "zod";

/**
 * Schema for enabling pre-orders on a product
 */
export const enablePreOrderSchema = z.object({
  shopifyProductId: z.string().min(1, "Product ID is required"),
  productTitle: z.string().min(1, "Product title is required"),
  productHandle: z.string().min(1, "Product handle is required"),
  imageUrl: z.string().nullable().optional(),
  shopifyVariantId: z.string().nullable().optional(),
  variantTitle: z.string().nullable().optional(),
  buttonText: z
    .string()
    .min(1, "Button text is required")
    .max(50, "Button text must be 50 characters or less")
    .default("Pre-Order Now"),
  message: z
    .string()
    .max(200, "Message must be 200 characters or less")
    .nullable()
    .optional(),
  expectedShipDate: z
    .string()
    .refine(
      (val) => {
        if (!val) return true;
        const date = new Date(val);
        return !isNaN(date.getTime()) && date > new Date();
      },
      { message: "Ship date must be a valid future date" }
    )
    .nullable()
    .optional(),
  maxQuantity: z
    .number()
    .int("Must be a whole number")
    .min(1, "Must be at least 1")
    .nullable()
    .optional(),
});

/**
 * Schema for updating pre-order settings
 */
export const updatePreOrderSchema = z.object({
  buttonText: z
    .string()
    .min(1, "Button text is required")
    .max(50, "Button text must be 50 characters or less")
    .optional(),
  message: z
    .string()
    .max(200, "Message must be 200 characters or less")
    .nullable()
    .optional(),
  expectedShipDate: z
    .string()
    .refine(
      (val) => {
        if (!val) return true;
        const date = new Date(val);
        return !isNaN(date.getTime()) && date > new Date();
      },
      { message: "Ship date must be a valid future date" }
    )
    .nullable()
    .optional(),
  maxQuantity: z
    .number()
    .int("Must be a whole number")
    .min(1, "Must be at least 1")
    .nullable()
    .optional(),
});

/**
 * Schema for bulk enabling pre-orders
 */
export const bulkEnableSchema = z.object({
  products: z.array(
    z.object({
      shopifyProductId: z.string().min(1),
      productTitle: z.string().min(1),
      productHandle: z.string().min(1),
      imageUrl: z.string().nullable().optional(),
    })
  ).min(1, "At least one product is required"),
  config: z.object({
    buttonText: z.string().min(1).max(50).default("Pre-Order Now"),
    message: z.string().max(200).nullable().optional(),
    expectedShipDate: z.string().nullable().optional(),
    maxQuantity: z.number().int().min(1).nullable().optional(),
  }),
});

/**
 * Schema for bulk disabling pre-orders
 */
export const bulkDisableSchema = z.object({
  shopifyProductIds: z.array(z.string().min(1)).min(1, "At least one product is required"),
});

/**
 * Schema for shop settings
 */
export const shopSettingsSchema = z.object({
  defaultButtonText: z
    .string()
    .min(1, "Button text is required")
    .max(50, "Button text must be 50 characters or less")
    .default("Pre-Order Now"),
  defaultMessage: z.string().max(200).nullable().optional(),
  defaultMaxQuantity: z.number().int().min(1).nullable().optional(),
  emailNotifications: z.boolean().default(true),
  notificationEmail: z.string().email("Must be a valid email").nullable().optional(),
  notifyOnPreOrder: z.boolean().default(true),
  notifyBeforeShipDate: z.boolean().default(true),
  notifyDaysBefore: z.number().int().min(1).max(30).default(3),
  tagOrders: z.boolean().default(true),
  tagName: z.string().min(1).max(50).default("pre-order"),
  addOrderNote: z.boolean().default(true),
});

export type EnablePreOrderInput = z.infer<typeof enablePreOrderSchema>;
export type UpdatePreOrderInput = z.infer<typeof updatePreOrderSchema>;
export type BulkEnableInput = z.infer<typeof bulkEnableSchema>;
export type BulkDisableInput = z.infer<typeof bulkDisableSchema>;
export type ShopSettingsInput = z.infer<typeof shopSettingsSchema>;
