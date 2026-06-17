-- PreLaunch Database Migration
-- Supabase PostgreSQL

-- Session storage (required by Shopify app)
CREATE TABLE IF NOT EXISTS "Session" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "scope" TEXT,
    "expires" TIMESTAMP(3),
    "accessToken" TEXT NOT NULL,
    "userId" BIGINT,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "accountOwner" BOOLEAN NOT NULL DEFAULT false,
    "locale" TEXT,
    "collaborator" BOOLEAN DEFAULT false,
    "emailVerified" BOOLEAN DEFAULT false,
    "refreshToken" TEXT,
    "refreshTokenExpires" TIMESTAMP(3),
    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Session_shop_idx" ON "Session"("shop");

-- Shop table
CREATE TABLE IF NOT EXISTS "Shop" (
    "id" TEXT NOT NULL,
    "shopifyDomain" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "installedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uninstalledAt" TIMESTAMP(3),
    "name" TEXT,
    "email" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "timezone" TEXT,
    "planName" TEXT NOT NULL DEFAULT 'free',
    "billingInterval" TEXT NOT NULL DEFAULT 'monthly',
    "trialEndsAt" TIMESTAMP(3),
    "subscriptionId" TEXT,
    "preordersThisMonth" INTEGER NOT NULL DEFAULT 0,
    "preordersLimit" INTEGER NOT NULL DEFAULT 10,
    "resetDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "onboardingCompleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Shop_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Shop_shopifyDomain_key" ON "Shop"("shopifyDomain");
CREATE INDEX IF NOT EXISTS "Shop_shopifyDomain_idx" ON "Shop"("shopifyDomain");

-- Shop Settings
CREATE TABLE IF NOT EXISTS "ShopSettings" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "defaultButtonText" TEXT NOT NULL DEFAULT 'Pre-Order Now',
    "defaultMessage" TEXT,
    "defaultMaxQuantity" INTEGER,
    "emailNotifications" BOOLEAN NOT NULL DEFAULT true,
    "notificationEmail" TEXT,
    "notifyOnPreOrder" BOOLEAN NOT NULL DEFAULT true,
    "notifyBeforeShipDate" BOOLEAN NOT NULL DEFAULT true,
    "notifyDaysBefore" INTEGER NOT NULL DEFAULT 3,
    "tagOrders" BOOLEAN NOT NULL DEFAULT true,
    "tagName" TEXT NOT NULL DEFAULT 'pre-order',
    "addOrderNote" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ShopSettings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ShopSettings_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "ShopSettings_shopId_key" ON "ShopSettings"("shopId");

-- Pre-order Products
CREATE TABLE IF NOT EXISTS "PreOrderProduct" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "shopifyProductId" TEXT NOT NULL,
    "shopifyVariantId" TEXT,
    "productTitle" TEXT NOT NULL,
    "variantTitle" TEXT,
    "imageUrl" TEXT,
    "productHandle" TEXT NOT NULL,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "buttonText" TEXT NOT NULL DEFAULT 'Pre-Order Now',
    "message" TEXT,
    "expectedShipDate" TIMESTAMP(3),
    "maxQuantity" INTEGER,
    "currentCount" INTEGER NOT NULL DEFAULT 0,
    "enabledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "disabledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PreOrderProduct_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PreOrderProduct_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "PreOrderProduct_shopId_shopifyProductId_shopifyVariantId_key" ON "PreOrderProduct"("shopId", "shopifyProductId", "shopifyVariantId");
CREATE INDEX IF NOT EXISTS "PreOrderProduct_shopId_isEnabled_idx" ON "PreOrderProduct"("shopId", "isEnabled");
CREATE INDEX IF NOT EXISTS "PreOrderProduct_shopifyProductId_idx" ON "PreOrderProduct"("shopifyProductId");

-- Pre-order Orders
CREATE TABLE IF NOT EXISTS "PreOrderOrder" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "preOrderProductId" TEXT NOT NULL,
    "shopifyOrderId" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "orderName" TEXT NOT NULL,
    "customerId" TEXT,
    "customerEmail" TEXT,
    "customerName" TEXT,
    "quantity" INTEGER NOT NULL,
    "pricePerItem" DECIMAL(10,2) NOT NULL,
    "totalPrice" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "expectedShipDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'pending',
    "shippedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "fulfillmentStatus" TEXT,
    "financialStatus" TEXT,
    "merchantNotified" BOOLEAN NOT NULL DEFAULT false,
    "customerNotified" BOOLEAN NOT NULL DEFAULT false,
    "orderCreatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PreOrderOrder_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "PreOrderOrder_shopId_fkey" FOREIGN KEY ("shopId") REFERENCES "Shop"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PreOrderOrder_preOrderProductId_fkey" FOREIGN KEY ("preOrderProductId") REFERENCES "PreOrderProduct"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "PreOrderOrder_shopId_shopifyOrderId_key" ON "PreOrderOrder"("shopId", "shopifyOrderId");
CREATE INDEX IF NOT EXISTS "PreOrderOrder_shopId_status_idx" ON "PreOrderOrder"("shopId", "status");
CREATE INDEX IF NOT EXISTS "PreOrderOrder_preOrderProductId_idx" ON "PreOrderOrder"("preOrderProductId");
CREATE INDEX IF NOT EXISTS "PreOrderOrder_orderCreatedAt_idx" ON "PreOrderOrder"("orderCreatedAt");

-- Webhook Log
CREATE TABLE IF NOT EXISTS "WebhookLog" (
    "id" TEXT NOT NULL,
    "shopId" TEXT,
    "topic" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "processed" BOOLEAN NOT NULL DEFAULT false,
    "processingError" TEXT,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    CONSTRAINT "WebhookLog_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "WebhookLog_shopId_topic_receivedAt_idx" ON "WebhookLog"("shopId", "topic", "receivedAt");

-- Billing Events
CREATE TABLE IF NOT EXISTS "BillingEvent" (
    "id" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "planName" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "chargeId" TEXT,
    "status" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "BillingEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "BillingEvent_shopId_createdAt_idx" ON "BillingEvent"("shopId", "createdAt");

-- Enable Row Level Security (Supabase best practice)
ALTER TABLE "Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Shop" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ShopSettings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PreOrderProduct" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PreOrderOrder" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "WebhookLog" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "BillingEvent" ENABLE ROW LEVEL SECURITY;

-- Create policies for service role (full access from backend)
-- The app connects via service role, so these allow full access
CREATE POLICY "Service role full access" ON "Session" FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON "Shop" FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON "ShopSettings" FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON "PreOrderProduct" FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON "PreOrderOrder" FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON "WebhookLog" FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Service role full access" ON "BillingEvent" FOR ALL USING (true) WITH CHECK (true);
