import { describe, it, expect } from "vitest";
import {
  enablePreOrderSchema,
  updatePreOrderSchema,
  bulkEnableSchema,
  bulkDisableSchema,
  shopSettingsSchema,
} from "./validators.server";

describe("enablePreOrderSchema", () => {
  const validInput = {
    shopifyProductId: "gid://shopify/Product/123",
    productTitle: "Test Product",
    productHandle: "test-product",
    buttonText: "Pre-Order Now",
  };

  it("accepts valid input", () => {
    const result = enablePreOrderSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("rejects empty product ID", () => {
    const result = enablePreOrderSchema.safeParse({ ...validInput, shopifyProductId: "" });
    expect(result.success).toBe(false);
  });

  it("rejects button text over 50 chars", () => {
    const result = enablePreOrderSchema.safeParse({
      ...validInput,
      buttonText: "a".repeat(51),
    });
    expect(result.success).toBe(false);
  });

  it("rejects message over 200 chars", () => {
    const result = enablePreOrderSchema.safeParse({
      ...validInput,
      message: "a".repeat(201),
    });
    expect(result.success).toBe(false);
  });

  it("accepts null optional fields", () => {
    const result = enablePreOrderSchema.safeParse({
      ...validInput,
      imageUrl: null,
      shopifyVariantId: null,
      variantTitle: null,
      message: null,
      expectedShipDate: null,
      maxQuantity: null,
    });
    expect(result.success).toBe(true);
  });

  it("rejects past ship date", () => {
    const result = enablePreOrderSchema.safeParse({
      ...validInput,
      expectedShipDate: "2020-01-01",
    });
    expect(result.success).toBe(false);
  });

  it("accepts future ship date", () => {
    const future = new Date();
    future.setFullYear(future.getFullYear() + 1);
    const result = enablePreOrderSchema.safeParse({
      ...validInput,
      expectedShipDate: future.toISOString().split("T")[0],
    });
    expect(result.success).toBe(true);
  });

  it("rejects maxQuantity of 0", () => {
    const result = enablePreOrderSchema.safeParse({ ...validInput, maxQuantity: 0 });
    expect(result.success).toBe(false);
  });

  it("rejects non-integer maxQuantity", () => {
    const result = enablePreOrderSchema.safeParse({ ...validInput, maxQuantity: 1.5 });
    expect(result.success).toBe(false);
  });
});

describe("updatePreOrderSchema", () => {
  it("accepts partial update", () => {
    const result = updatePreOrderSchema.safeParse({ buttonText: "Buy Now" });
    expect(result.success).toBe(true);
  });

  it("accepts empty object", () => {
    const result = updatePreOrderSchema.safeParse({});
    expect(result.success).toBe(true);
  });

  it("rejects invalid button text", () => {
    const result = updatePreOrderSchema.safeParse({ buttonText: "" });
    expect(result.success).toBe(false);
  });
});

describe("bulkEnableSchema", () => {
  it("accepts valid bulk input", () => {
    const result = bulkEnableSchema.safeParse({
      products: [
        { shopifyProductId: "gid://1", productTitle: "A", productHandle: "a" },
        { shopifyProductId: "gid://2", productTitle: "B", productHandle: "b" },
      ],
      config: { buttonText: "Pre-Order" },
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty products array", () => {
    const result = bulkEnableSchema.safeParse({
      products: [],
      config: { buttonText: "Pre-Order" },
    });
    expect(result.success).toBe(false);
  });
});

describe("bulkDisableSchema", () => {
  it("accepts valid IDs array", () => {
    const result = bulkDisableSchema.safeParse({
      shopifyProductIds: ["gid://1", "gid://2"],
    });
    expect(result.success).toBe(true);
  });

  it("rejects empty array", () => {
    const result = bulkDisableSchema.safeParse({ shopifyProductIds: [] });
    expect(result.success).toBe(false);
  });
});

describe("shopSettingsSchema", () => {
  it("applies defaults correctly", () => {
    const result = shopSettingsSchema.safeParse({});
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.defaultButtonText).toBe("Pre-Order Now");
      expect(result.data.emailNotifications).toBe(true);
      expect(result.data.notifyOnPreOrder).toBe(true);
      expect(result.data.notifyDaysBefore).toBe(3);
      expect(result.data.tagOrders).toBe(true);
      expect(result.data.tagName).toBe("pre-order");
      expect(result.data.addOrderNote).toBe(true);
    }
  });

  it("validates notification email format", () => {
    const result = shopSettingsSchema.safeParse({ notificationEmail: "not-an-email" });
    expect(result.success).toBe(false);
  });

  it("accepts valid notification email", () => {
    const result = shopSettingsSchema.safeParse({ notificationEmail: "test@example.com" });
    expect(result.success).toBe(true);
  });

  it("rejects notifyDaysBefore over 30", () => {
    const result = shopSettingsSchema.safeParse({ notifyDaysBefore: 31 });
    expect(result.success).toBe(false);
  });
});
