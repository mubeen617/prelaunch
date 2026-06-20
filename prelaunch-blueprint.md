# PreLaunch - Complete Development Blueprint
## Shopify Pre-Order Manager App

**Last Updated**: June 18, 2026  
**Build Time**: 21 days (3 weeks)  
**Developer**: Solo  
**Target MRR Month 6**: $1,800-4,000  

---

## Table of Contents
1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Architecture](#architecture)
4. [Day-by-Day Build Plan](#day-by-day-build-plan)
5. [Feature Specifications](#feature-specifications)
6. [Database Schema](#database-schema)
7. [API Endpoints](#api-endpoints)
8. [Shopify API Integration](#shopify-api-integration)
9. [UI/UX Design](#uiux-design)
10. [Testing Strategy](#testing-strategy)
11. [Deployment](#deployment)
12. [App Store Submission](#app-store-submission)
13. [Marketing & Launch](#marketing--launch)
14. [Revenue Model](#revenue-model)
15. [Maintenance & Support](#maintenance--support)

---

## Project Overview

### What is PreLaunch?
A Shopify app that enables merchants to accept pre-orders for out-of-stock or upcoming products in 3 clicks.

### Core Value Proposition
"Accept pre-orders on out-of-stock products. Increase revenue. Zero setup complexity."

### Target Customers
- Fashion/apparel stores (seasonal launches)
- Electronics retailers (new product releases)
- Handmade/craft sellers (made-to-order)
- Book publishers (pre-releases)
- Collectibles stores (limited editions)

### Success Metrics
- **Install to Activation**: 80%+ (merchant enables first pre-order within 24hrs)
- **Free to Paid Conversion**: 60%+
- **Monthly Churn**: < 8%
- **Average Revenue Per User (ARPU)**: $20/month
- **Month 6 MRR Target**: $1,800

---

## Tech Stack

### Backend
- **Runtime**: Node.js 24 LTS (latest)
- **Framework**: Remix (Shopify recommended for 2026)
- **Database**: PostgreSQL 16 (via Railway or Supabase)
- **ORM**: Prisma 5.x
- **Session Storage**: Redis (Upstash free tier)
- **Job Queue**: BullMQ (for background jobs)

### Frontend
- **Framework**: React 18
- **UI Library**: Shopify Polaris 13.x (official design system)
- **Styling**: Polaris CSS + Tailwind CSS (for custom styling)
- **State Management**: React Context + Remix loaders
- **Form Handling**: Remix actions + Zod validation

### Shopify Integration
- **API Version**: 2026-04 (use latest stable)
- **API Type**: GraphQL Admin API (mandatory as of April 2025)
- **Auth**: OAuth 2.0 (session tokens)
- **Webhooks**: GDPR webhooks + custom webhooks
- **App Extensions**: Checkout UI Extensions, Admin Link

### DevOps & Hosting
- **Hosting**: Vercel (recommended for Shopify Remix apps)
- **Database**: Railway PostgreSQL (free tier: 500MB) or Supabase
- **Redis**: Upstash (free tier: 10K commands/day)
- **CDN**: Vercel Edge Network (included)
- **Monitoring**: Sentry (free tier)
- **Analytics**: PostHog (open source, self-hosted or cloud)

### Development Tools
- **Package Manager**: pnpm (faster than npm)
- **CLI**: Shopify CLI 3.x (@shopify/cli)
- **Testing**: Vitest (unit) + Playwright (e2e)
- **Linting**: ESLint + Prettier
- **Git Hooks**: Husky + lint-staged
- **Environment**: .env files + Doppler (secrets management)

---

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Shopify Store                             │
│  ┌──────────────────┐         ┌──────────────────┐             │
│  │  Product Pages   │────────▶│  App Extensions  │             │
│  │  (Pre-Order UI)  │         │  (Theme Block)   │             │
│  └──────────────────┘         └──────────────────┘             │
└─────────────────────────────────────────────────────────────────┘
                               │
                               │ OAuth + API Calls
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    PreLaunch Backend (Vercel)                    │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                     Remix App Router                        │ │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  │ │
│  │  │  OAuth   │  │  Admin   │  │ GraphQL  │  │ Webhooks │  │ │
│  │  │  Routes  │  │  Dashboard│  │  Proxy   │  │ Handler  │  │ │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘  │ │
│  └────────────────────────────────────────────────────────────┘ │
│                               │                                  │
│                               ▼                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │                    Business Logic Layer                     │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │ │
│  │  │  PreOrder    │  │  Inventory   │  │  Billing     │    │ │
│  │  │  Service     │  │  Manager     │  │  Service     │    │ │
│  │  └──────────────┘  └──────────────┘  └──────────────┘    │ │
│  └────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                        Data Layer                                │
│  ┌──────────────────┐         ┌──────────────────┐             │
│  │  PostgreSQL      │         │  Redis Cache     │             │
│  │  (Primary DB)    │         │  (Sessions)      │             │
│  └──────────────────┘         └──────────────────┘             │
└─────────────────────────────────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    External Services                             │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐ │
│  │ Shopify GraphQL  │  │ Shopify Billing  │  │   Sentry     │ │
│  │      API         │  │      API         │  │  (Errors)    │ │
│  └──────────────────┘  └──────────────────┘  └──────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

### Data Flow: Creating a Pre-Order

```
1. Merchant enables pre-order in admin dashboard
   │
   ├─▶ POST /api/products/:id/enable-preorder
   │
   ├─▶ PreOrderService.enable()
   │   ├─▶ Save to PostgreSQL (preorder_products table)
   │   ├─▶ Update product metafield via Shopify GraphQL
   │   └─▶ Invalidate cache (Redis)
   │
   └─▶ Return success response

2. Customer visits product page
   │
   ├─▶ Storefront loads theme app extension
   │
   ├─▶ Extension checks product metafield
   │   └─▶ If preorder enabled: Show "Pre-Order Now" button
   │
   └─▶ Customer clicks "Pre-Order Now"

3. Order is placed
   │
   ├─▶ Shopify creates order
   │
   ├─▶ Webhook: orders/create → /webhooks/orders/create
   │
   ├─▶ Check if order contains pre-order products (via metafield)
   │
   ├─▶ If yes:
   │   ├─▶ Add "pre-order" tag to order
   │   ├─▶ Add order note with expected ship date
   │   ├─▶ Save to preorder_orders table
   │   └─▶ Send notification email to merchant
   │
   └─▶ Return 200 OK
```

---

## Day-by-Day Build Plan

### Week 1: Foundation & Setup (Days 1-7)

#### **Day 1: Project Setup & Shopify Partner Configuration**
- [ ] Create Shopify Partners account (partners.shopify.com)
- [ ] Create development store for testing
- [ ] Create app in Partner Dashboard
  - App name: "PreLaunch"
  - App URL: https://prelaunch-app.vercel.app
  - Redirect URL: https://prelaunch-app.vercel.app/auth/callback
- [ ] Note down API credentials (Client ID, Client Secret)
- [ ] Install Shopify CLI: `npm install -g @shopify/cli`
- [ ] Initialize Remix app: `npm create @shopify/app@latest`
  - Choose: Remix template
  - Choose: TypeScript
- [ ] Initialize git repo
- [ ] Create GitHub repository
- [ ] Set up project structure:
```
prelaunch/
├── app/
│   ├── routes/          # Remix routes
│   ├── components/      # React components
│   ├── services/        # Business logic
│   ├── models/          # Prisma models
│   ├── lib/             # Utilities
│   └── styles/          # CSS
├── prisma/
│   └── schema.prisma    # Database schema
├── public/              # Static assets
├── extensions/          # Shopify app extensions
└── tests/               # Test files
```
- [ ] Set up environment variables (.env.local)
- [ ] Install dependencies: Polaris, Prisma, GraphQL

**Deliverable**: Bootstrapped Remix app running on localhost:3000

---

#### **Day 2: Database Setup & Authentication**
- [ ] Set up Railway PostgreSQL database (or Supabase)
- [ ] Set up Upstash Redis for sessions
- [ ] Define Prisma schema (see Database Schema section below)
- [ ] Run migrations: `npx prisma migrate dev`
- [ ] Implement OAuth flow
  - `/auth` - Redirect to Shopify OAuth
  - `/auth/callback` - Handle OAuth callback
  - `/auth/logout` - Clear session
- [ ] Implement session management (Redis storage)
- [ ] Test OAuth flow with development store
- [ ] Implement app bridge authentication (session tokens)

**Deliverable**: Working OAuth + session storage

---

#### **Day 3: Shopify GraphQL Integration**
- [ ] Set up GraphQL client (use @shopify/shopify-api)
- [ ] Create Shopify API service (`app/services/shopify.server.ts`)
- [ ] Implement core GraphQL queries:
  - `getProduct(id)` - Fetch product details
  - `getProducts(first: 50)` - List products
  - `getProductVariants(productId)` - Get variants
- [ ] Implement core GraphQL mutations:
  - `productUpdate` - Update product metafields
  - `orderUpdate` - Update order tags/notes
- [ ] Test queries in GraphiQL
- [ ] Add error handling and rate limiting logic
- [ ] Implement retry mechanism for failed API calls

**Deliverable**: Working Shopify API integration

---

#### **Day 4: Admin Dashboard - Product List**
- [ ] Create admin route: `/app/dashboard`
- [ ] Build product list UI using Polaris components
  - Use `<Page>`, `<Card>`, `<ResourceList>`
- [ ] Fetch products from Shopify API
- [ ] Display product image, title, price, variants
- [ ] Add search/filter functionality
- [ ] Add pagination (50 products per page)
- [ ] Show pre-order status badge (enabled/disabled)
- [ ] Add loading states and empty states

**Deliverable**: Product listing page with Polaris UI

---

#### **Day 5: Enable Pre-Order Functionality**
- [ ] Create API route: `POST /api/products/:id/enable-preorder`
- [ ] Implement PreOrderService.enable()
  - Save to `preorder_products` table
  - Update product metafield via GraphQL
  - Cache invalidation
- [ ] Add "Enable Pre-Order" button to product list
- [ ] Create pre-order configuration modal:
  - Custom button text (default: "Pre-Order Now")
  - Expected ship date (date picker)
  - Max pre-order quantity (optional)
  - Pre-order message (optional)
- [ ] Form validation with Zod
- [ ] Success toast notification
- [ ] Error handling

**Deliverable**: Merchants can enable pre-orders on products

---

#### **Day 6: Disable Pre-Order & Bulk Actions**
- [ ] Create API route: `POST /api/products/:id/disable-preorder`
- [ ] Implement PreOrderService.disable()
- [ ] Add "Disable Pre-Order" button
- [ ] Confirmation modal before disabling
- [ ] Bulk actions:
  - Select multiple products (checkboxes)
  - Bulk enable pre-orders
  - Bulk disable pre-orders
- [ ] Update UI to show bulk action bar

**Deliverable**: Disable + bulk actions working

---

#### **Day 7: Pre-Order Dashboard Overview**
- [ ] Create dashboard home: `/app/dashboard`
- [ ] Display key metrics:
  - Total pre-order products
  - Total pre-orders (count)
  - Pre-order revenue (sum)
  - Recent pre-orders (last 10)
- [ ] Use Polaris `<Layout>` for responsive grid
- [ ] Add charts (use Recharts or Chart.js):
  - Pre-orders over time (line chart)
  - Top pre-order products (bar chart)
- [ ] Real-time updates (poll every 30 seconds)
- [ ] Export to CSV button

**Deliverable**: Dashboard with analytics

---

### Week 2: Storefront Integration (Days 8-14)

#### **Day 8: Theme App Extension Setup**
- [ ] Create theme app extension: `shopify app generate extension`
  - Choose: Theme App Extension
  - Name: "PreLaunch Pre-Order Button"
- [ ] Set up extension file structure:
```
extensions/prelaunch-button/
├── blocks/
│   └── preorder-button.liquid
├── snippets/
│   └── preorder-badge.liquid
└── assets/
    └── preorder-styles.css
```
- [ ] Create Liquid block: `preorder-button.liquid`
- [ ] Access product metafields in Liquid
- [ ] Test extension in development store theme editor

**Deliverable**: Basic theme extension loading

---

#### **Day 9: Pre-Order Button UI (Storefront)**
- [ ] Build pre-order button logic in Liquid:
```liquid
{% if product.metafields.prelaunch.enabled %}
  <button class="preorder-button">
    {{ product.metafields.prelaunch.button_text | default: "Pre-Order Now" }}
  </button>
  <p class="preorder-message">
    Ships on {{ product.metafields.prelaunch.ship_date | date: "%B %d, %Y" }}
  </p>
{% else %}
  <button class="add-to-cart-button">Add to Cart</button>
{% endif %}
```
- [ ] Style button with CSS (match Shopify themes)
- [ ] Add JavaScript for button functionality
  - Intercept "Add to Cart" form submission
  - Add pre-order data to cart
- [ ] Handle variant selection (size/color dropdowns)
- [ ] Mobile responsive design
- [ ] Test on 5 popular free Shopify themes

**Deliverable**: Pre-order button working on storefront

---

#### **Day 10: Inventory Override Logic**
- [ ] Research Shopify inventory management API
- [ ] Implement inventory override:
  - When pre-order enabled: Allow purchase at 0 inventory
  - When pre-order disabled: Respect inventory quantity
- [ ] Use `inventory_policy = "continue"` in product settings
- [ ] Set inventory to 0 but allow sales
- [ ] Add max pre-order quantity limit
- [ ] Update storefront button to show "X spots remaining"
- [ ] Test edge cases (variant-level inventory)

**Deliverable**: Pre-orders work with 0 inventory

---

#### **Day 11: Order Tagging & Webhooks**
- [ ] Register webhooks in Partner Dashboard:
  - `orders/create`
  - `orders/updated`
  - `app/uninstalled` (for cleanup)
  - GDPR webhooks (customers/data_request, etc.)
- [ ] Create webhook handler: `POST /webhooks/orders/create`
- [ ] Implement order processing logic:
  - Check if order contains pre-order products
  - Add "pre-order" tag to order via GraphQL
  - Add order note with ship date
  - Save to `preorder_orders` table
  - Send notification email to merchant
- [ ] Webhook verification (HMAC signature)
- [ ] Idempotency (prevent duplicate processing)
- [ ] Test webhook with Shopify CLI: `shopify webhook trigger`

**Deliverable**: Pre-orders automatically tagged

---

#### **Day 12: Pre-Order Management Page**
- [ ] Create route: `/app/pre-orders`
- [ ] Build pre-order list UI:
  - Display all pre-order orders
  - Show: Order number, customer, products, ship date, status
  - Filter by: Pending, Shipped, Cancelled
  - Search by order number or customer name
- [ ] Add actions:
  - Mark as shipped
  - Update ship date
  - Cancel pre-order
- [ ] Pagination (50 orders per page)
- [ ] Export to CSV
- [ ] Sync with Shopify orders (refresh button)

**Deliverable**: Pre-order management interface

---

#### **Day 13: Email Notifications**
- [ ] Set up email service (use Resend or Shopify Email API)
- [ ] Design email templates (HTML + text):
  - Merchant notification: "New pre-order received"
  - Merchant reminder: "Pre-order ship date approaching"
- [ ] Implement email service: `app/services/email.server.ts`
- [ ] Send email on pre-order creation (via webhook)
- [ ] Add email preferences to settings:
  - Enable/disable notifications
  - Notification email address
- [ ] Test email delivery

**Deliverable**: Email notifications working

---

#### **Day 14: Settings Page**
- [ ] Create route: `/app/settings`
- [ ] Build settings form:
  - Default button text
  - Default pre-order message
  - Email notification preferences
  - Max pre-orders per product (global default)
- [ ] Save settings to `shop_settings` table
- [ ] Apply settings as defaults when enabling pre-orders
- [ ] Form validation
- [ ] Success/error toasts

**Deliverable**: Customizable settings

---

### Week 3: Polish, Testing & Launch (Days 15-21)

#### **Day 15: Billing Integration**
- [ ] Set up Shopify Billing API
- [ ] Define pricing plans in Partner Dashboard:
  - **Free**: 10 pre-orders/month
  - **Starter**: $14.99/month (100 pre-orders)
  - **Pro**: $29.99/month (unlimited)
- [ ] Create billing routes:
  - `/app/billing` - Show current plan
  - `/app/billing/upgrade` - Upgrade modal
- [ ] Implement usage tracking:
  - Count pre-orders per month
  - Check limits before allowing new pre-orders
  - Show usage in dashboard ("8 of 10 pre-orders used")
- [ ] Implement upgrade flow:
  - Show upgrade modal when limit reached
  - Redirect to Shopify Billing API
  - Handle billing callback
- [ ] Test billing in development store

**Deliverable**: Working subscription billing

---

#### **Day 16: Onboarding Flow**
- [ ] Create onboarding route: `/app/onboarding`
- [ ] Build 3-step wizard:
  1. Welcome screen (explain what PreLaunch does)
  2. Enable first pre-order (guided tutorial)
  3. View storefront (link to product page)
- [ ] Save onboarding completion status
- [ ] Skip button (allow power users to skip)
- [ ] Show tooltips on first visit to dashboard
- [ ] Add help documentation links

**Deliverable**: Smooth onboarding experience

---

#### **Day 17: Error Handling & Edge Cases**
- [ ] Implement comprehensive error handling:
  - API rate limits (retry with backoff)
  - Network failures (show user-friendly errors)
  - Invalid data (validation errors)
  - Shopify API errors (parse and display)
- [ ] Add Sentry for error tracking
- [ ] Test edge cases:
  - Product deleted on Shopify (handle 404)
  - Merchant uninstalls app mid-request
  - Duplicate webhook deliveries
  - Product with 100+ variants
  - Non-English store (i18n considerations)
- [ ] Add logging (Winston or Pino)
- [ ] Create error boundary components

**Deliverable**: Robust error handling

---

#### **Day 18: Testing & QA**
- [ ] Write unit tests (Vitest):
  - PreOrderService tests
  - Shopify API client tests
  - Utility function tests
  - Target: 70%+ coverage
- [ ] Write integration tests:
  - API endpoint tests
  - Webhook handler tests
- [ ] Write E2E tests (Playwright):
  - OAuth flow
  - Enable/disable pre-order
  - Place pre-order on storefront
  - Check order tagged correctly
- [ ] Manual testing checklist:
  - Test on 3 different Shopify themes
  - Test on mobile (iOS Safari, Android Chrome)
  - Test with different product types (single variant, multi-variant)
  - Test billing upgrade flow
  - Test with 0, 1, 50, 100 products
- [ ] Fix all bugs found

**Deliverable**: Thoroughly tested app

---

#### **Day 19: Performance Optimization**
- [ ] Optimize database queries:
  - Add indexes to frequently queried columns
  - Use Prisma query optimization
- [ ] Implement caching:
  - Cache product data (Redis, 5 min TTL)
  - Cache shop settings (Redis, 1 hour TTL)
- [ ] Optimize frontend:
  - Code splitting (React.lazy)
  - Image optimization (Shopify CDN)
  - Lazy load components
- [ ] Optimize API calls:
  - Batch GraphQL queries
  - Use GraphQL fragments
  - Implement request deduplication
- [ ] Monitor performance:
  - Add timing logs
  - Track API call duration
  - Monitor webhook processing time
- [ ] Target metrics:
  - Dashboard load: < 2 seconds
  - API response time: < 500ms (p95)
  - Webhook processing: < 3 seconds

**Deliverable**: Fast, optimized app

---

#### **Day 20: App Store Listing Preparation**
- [ ] Create app listing assets:
  - App icon (512x512px PNG)
  - 5+ screenshots (1280x800px):
    1. Dashboard overview
    2. Enable pre-order modal
    3. Product list with pre-orders
    4. Pre-order button on storefront
    5. Pre-order management page
  - Demo video (60 seconds, optional but recommended)
- [ ] Write app description:
  - Short description (< 120 chars)
  - Long description (features, benefits)
  - Use cases & examples
- [ ] Write installation instructions
- [ ] Create privacy policy page: `/privacy`
- [ ] Create terms of service page: `/terms`
- [ ] Create support page with FAQ: `/support`
- [ ] Set up support email: support@prelaunch-app.com

**Deliverable**: App Store listing ready

---

#### **Day 21: Final Review & Submission**
- [ ] Final security review:
  - Check OAuth implementation
  - Verify webhook HMAC validation
  - Ensure GDPR compliance
  - No hardcoded secrets (use env vars)
- [ ] Final code review:
  - Remove console.logs
  - Remove commented code
  - Fix ESLint warnings
  - Update README.md
- [ ] Deploy to production (Vercel)
- [ ] Test production deployment
- [ ] Submit app for review in Partner Dashboard
- [ ] App review checklist:
  - App meets Shopify requirements
  - Privacy policy URL added
  - Support email added
  - All required scopes declared
  - Test installation on fresh store
- [ ] Monitor submission status (review takes 3-10 days)

**Deliverable**: App submitted to Shopify App Store 🚀

---

## Feature Specifications

### MVP Features (v1.0)

#### 1. Pre-Order Toggle
**User Story**: As a merchant, I want to enable pre-orders on specific products so I can sell items before they're in stock.

**Acceptance Criteria**:
- Merchant can enable/disable pre-orders from admin dashboard
- Changes take effect immediately on storefront
- Works for both single products and products with variants
- Persists across app reinstalls (stored in metafields)

**UI Flow**:
1. Merchant views product list in dashboard
2. Clicks "Enable Pre-Order" button on a product
3. Modal opens with configuration options
4. Fills in details and clicks "Save"
5. Product card updates to show "Pre-Order Enabled" badge

---

#### 2. Custom Button Text
**User Story**: As a merchant, I want to customize the pre-order button text to match my brand voice.

**Acceptance Criteria**:
- Default text: "Pre-Order Now"
- Merchant can customize per product
- Supports emojis and special characters
- Character limit: 50 characters
- Preview shown in modal before saving

**Examples**:
- "Reserve Yours Now"
- "Order Early - Ships June 15"
- "🔥 Pre-Order - Limited Stock"

---

#### 3. Expected Availability Date
**User Story**: As a merchant, I want to show customers when pre-ordered items will ship.

**Acceptance Criteria**:
- Date picker in enable pre-order modal
- Date displayed on product page below button
- Format: "Ships on June 15, 2026" or "Available June 2026"
- Optional field (can leave blank)
- Updates automatically if merchant changes date

**UI Display**:
```
┌────────────────────────────┐
│   [Pre-Order Now Button]   │
│                            │
│   Ships on June 15, 2026   │
└────────────────────────────┘
```

---

#### 4. Order Auto-Tagging
**User Story**: As a merchant, I want pre-orders automatically tagged so I can filter them in my order list.

**Acceptance Criteria**:
- Orders containing pre-order products automatically get "pre-order" tag
- Tag added via webhook within 5 seconds of order creation
- Visible in Shopify admin order list
- Can filter orders by "pre-order" tag
- Tag persists even if app is uninstalled

---

#### 5. Inventory Override
**User Story**: As a merchant, I want customers to purchase products even when inventory is zero.

**Acceptance Criteria**:
- When pre-order enabled: Allow purchases at 0 inventory
- When pre-order disabled: Respect normal inventory rules
- Works with Shopify's "Continue selling when out of stock" setting
- Supports variant-level inventory tracking
- No inventory deduction on pre-orders (or deduct from separate pool)

**Technical Implementation**:
- Use `inventory_policy: "continue"` in product settings
- Or use inventory metafield override

---

#### 6. Max Pre-Order Quantity
**User Story**: As a merchant, I want to limit how many pre-orders I accept to manage production capacity.

**Acceptance Criteria**:
- Optional field when enabling pre-order
- If set, button disabled after limit reached
- Shows "X of Y pre-orders remaining"
- Updates in real-time across all storefront instances
- Merchant can increase limit anytime

**Example**:
```
Pre-Order Now
50 of 100 spots remaining
```

---

#### 7. Admin Dashboard
**User Story**: As a merchant, I want a central dashboard to manage all pre-orders.

**Sections**:

**a. Overview (Home)**
- Total pre-order products
- Total pre-orders received
- Pre-order revenue
- Recent pre-orders (last 10)

**b. Products Tab**
- List all products
- Show pre-order status badge
- Enable/disable pre-orders
- Bulk actions

**c. Orders Tab**
- List all pre-orders
- Filter by status (pending, shipped, cancelled)
- Search by order number or customer
- Mark as shipped
- Export to CSV

**d. Settings Tab**
- Default button text
- Default pre-order message
- Email notification preferences
- Billing & plan info

---

### Phase 2 Features (v1.1 - Month 2-3)

#### 8. Partial Payment / Deposits
- Charge deposit (e.g., 30%) on pre-order
- Charge remaining balance when item ships
- Integrates with Shopify Payments

#### 9. Auto-Disable When Stock Arrives
- Monitor inventory levels
- Automatically disable pre-order when inventory > 0
- Send notification to merchant

#### 10. Bulk Product Management
- Select multiple products
- Bulk enable/disable pre-orders
- Bulk update ship dates

#### 11. Custom Email Templates
- Customize merchant notification emails
- Add logo and branding
- Personalize customer communication

#### 12. Advanced Analytics
- Pre-order conversion rate
- Revenue by product
- Customer segmentation (first-time vs repeat)
- Export to Google Sheets

---

### Phase 3 Features (v1.2 - Month 4-6)

#### 13. Countdown Timer
- Show "Pre-order ends in 3 days" on product page
- Creates urgency

#### 14. Waiting List
- Collect emails for sold-out items
- Notify when back in stock

#### 15. Multi-Language Support
- Translate button text
- Support 10+ languages

#### 16. Tiered Pre-Order Pricing
- Early bird discount (first 50 orders get 10% off)
- Progressive pricing

#### 17. Inventory App Integrations
- Sync with popular inventory apps
- Auto-update ship dates based on supplier data

---

## Database Schema

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// Stores Shopify shop information
model Shop {
  id                String   @id @default(cuid())
  shopifyDomain     String   @unique // mystore.myshopify.com
  accessToken       String   // OAuth access token (encrypted)
  scope             String   // OAuth scopes granted
  isActive          Boolean  @default(true)
  installedAt       DateTime @default(now())
  uninstalledAt     DateTime?
  
  // Shop details
  name              String?
  email             String?
  currency          String   @default("USD")
  timezone          String?
  
  // Subscription info
  planName          String   @default("free") // free, starter, pro
  billingInterval   String   @default("monthly")
  trialEndsAt       DateTime?
  subscriptionId    String?  // Shopify recurring charge ID
  
  // Usage tracking
  preordersThisMonth Int     @default(0)
  preordersLimit     Int     @default(10) // Based on plan
  resetDate          DateTime @default(now()) // Reset monthly
  
  // Relations
  settings          ShopSettings?
  products          PreOrderProduct[]
  orders            PreOrderOrder[]
  
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
  
  @@index([shopifyDomain])
}

// Shop-level settings
model ShopSettings {
  id                     String   @id @default(cuid())
  shopId                 String   @unique
  shop                   Shop     @relation(fields: [shopId], references: [id], onDelete: Cascade)
  
  // Default pre-order settings
  defaultButtonText      String   @default("Pre-Order Now")
  defaultMessage         String?
  defaultMaxQuantity     Int?
  
  // Email settings
  emailNotifications     Boolean  @default(true)
  notificationEmail      String?  // If different from shop email
  notifyOnPreOrder       Boolean  @default(true)
  notifyBeforeShipDate   Boolean  @default(true)
  notifyDaysBefore       Int      @default(3)
  
  // Advanced settings
  tagOrders              Boolean  @default(true)
  tagName                String   @default("pre-order")
  addOrderNote           Boolean  @default(true)
  
  createdAt              DateTime @default(now())
  updatedAt              DateTime @updatedAt
}

// Pre-order enabled products
model PreOrderProduct {
  id                String   @id @default(cuid())
  shopId            String
  shop              Shop     @relation(fields: [shopId], references: [id], onDelete: Cascade)
  
  // Shopify product info
  shopifyProductId  String   // gid://shopify/Product/123456
  shopifyVariantId  String?  // If pre-order applies to specific variant
  productTitle      String
  variantTitle      String?
  imageUrl          String?
  productHandle     String   // URL slug
  
  // Pre-order configuration
  isEnabled         Boolean  @default(true)
  buttonText        String   @default("Pre-Order Now")
  message           String?
  expectedShipDate  DateTime?
  maxQuantity       Int?     // Max pre-orders allowed
  currentCount      Int      @default(0) // How many pre-orders so far
  
  // Timestamps
  enabledAt         DateTime @default(now())
  disabledAt        DateTime?
  
  // Relations
  orders            PreOrderOrder[]
  
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt
  
  @@unique([shopId, shopifyProductId, shopifyVariantId])
  @@index([shopId, isEnabled])
  @@index([shopifyProductId])
}

// Pre-order orders tracking
model PreOrderOrder {
  id                   String   @id @default(cuid())
  shopId               String
  shop                 Shop     @relation(fields: [shopId], references: [id], onDelete: Cascade)
  
  preOrderProductId    String
  preOrderProduct      PreOrderProduct @relation(fields: [preOrderProductId], references: [id], onDelete: Cascade)
  
  // Shopify order info
  shopifyOrderId       String   // gid://shopify/Order/123456
  orderNumber          String   // #1001
  orderName            String   // #1001 or ORD-1001
  
  // Customer info
  customerId           String?
  customerEmail        String?
  customerName         String?
  
  // Order details
  quantity             Int
  pricePerItem         Decimal  @db.Decimal(10, 2)
  totalPrice           Decimal  @db.Decimal(10, 2)
  currency             String   @default("USD")
  
  // Pre-order specific
  expectedShipDate     DateTime?
  status               String   @default("pending") // pending, shipped, cancelled
  shippedAt            DateTime?
  cancelledAt          DateTime?
  
  // Tracking
  fulfillmentStatus    String?  // unfulfilled, partial, fulfilled
  financialStatus      String?  // pending, paid, refunded
  
  // Notifications
  merchantNotified     Boolean  @default(false)
  customerNotified     Boolean  @default(false)
  
  // Timestamps
  orderCreatedAt       DateTime // When Shopify order was created
  createdAt            DateTime @default(now())
  updatedAt            DateTime @updatedAt
  
  @@unique([shopId, shopifyOrderId])
  @@index([shopId, status])
  @@index([preOrderProductId])
  @@index([orderCreatedAt])
}

// Webhook events log (for debugging)
model WebhookLog {
  id            String   @id @default(cuid())
  shopId        String?
  topic         String   // orders/create, app/uninstalled, etc.
  payload       Json     // Full webhook payload
  processed     Boolean  @default(false)
  processingError String?
  receivedAt    DateTime @default(now())
  processedAt   DateTime?
  
  @@index([shopId, topic, receivedAt])
}

// Billing events
model BillingEvent {
  id                String   @id @default(cuid())
  shopId            String
  eventType         String   // subscription_created, subscription_updated, charge_activated
  planName          String
  price             Decimal  @db.Decimal(10, 2)
  chargeId          String?  // Shopify charge ID
  status            String   // pending, active, cancelled
  
  createdAt         DateTime @default(now())
  
  @@index([shopId, createdAt])
}
```

**Database Indexes Strategy**:
- Frequently queried fields get indexes (shopId, shopifyProductId, status)
- Composite indexes for common filter combinations
- Keep indexes minimal to avoid write performance impact

**Estimated Database Size**:
- 100 shops with 50 products each = 5,000 rows in PreOrderProduct
- 10 pre-orders per product = 50,000 rows in PreOrderOrder
- Total size after 6 months: ~100MB (well within free tiers)

---

## API Endpoints

### Authentication Routes

```
GET  /auth                    # Redirect to Shopify OAuth
GET  /auth/callback           # OAuth callback handler
POST /auth/logout             # Clear session and logout
GET  /auth/verify             # Verify current session (for SPA)
```

### Dashboard Routes (SSR with Remix)

```
GET  /app                     # Redirect to /app/dashboard
GET  /app/dashboard           # Main dashboard (overview)
GET  /app/products            # Product list
GET  /app/pre-orders          # Pre-order orders list
GET  /app/settings            # Settings page
GET  /app/billing             # Billing & plans
GET  /app/onboarding          # First-time setup wizard
```

### API Routes (JSON responses)

```
# Products
GET    /api/products                     # List products (paginated)
GET    /api/products/:id                 # Get single product
POST   /api/products/:id/enable          # Enable pre-order
POST   /api/products/:id/disable         # Disable pre-order
PATCH  /api/products/:id/update          # Update pre-order config
POST   /api/products/bulk-enable         # Bulk enable (array of IDs)
POST   /api/products/bulk-disable        # Bulk disable

# Pre-Orders
GET    /api/pre-orders                   # List pre-orders (paginated)
GET    /api/pre-orders/:id               # Get single pre-order
PATCH  /api/pre-orders/:id/ship          # Mark as shipped
PATCH  /api/pre-orders/:id/cancel        # Cancel pre-order
GET    /api/pre-orders/export            # Export CSV

# Settings
GET    /api/settings                     # Get shop settings
PATCH  /api/settings                     # Update settings

# Analytics
GET    /api/analytics/overview           # Dashboard stats
GET    /api/analytics/revenue            # Revenue over time
GET    /api/analytics/products           # Top pre-order products

# Billing
GET    /api/billing/usage                # Current usage stats
POST   /api/billing/upgrade              # Initiate upgrade flow
GET    /api/billing/return               # Billing callback handler
```

### Webhook Routes

```
POST /webhooks/orders/create             # New order created
POST /webhooks/orders/updated            # Order updated
POST /webhooks/products/update           # Product updated
POST /webhooks/app/uninstalled           # App uninstalled (cleanup)
POST /webhooks/gdpr/customers-data       # GDPR data request
POST /webhooks/gdpr/customers-redact     # GDPR deletion request
POST /webhooks/gdpr/shop-redact          # GDPR shop deletion
```

### Public Routes

```
GET  /                                   # Landing page (marketing site)
GET  /privacy                            # Privacy policy
GET  /terms                              # Terms of service
GET  /support                            # Support & FAQ
GET  /docs                               # API documentation (future)
```

---

## Shopify API Integration

### Required Scopes

Request these OAuth scopes:

```javascript
const SHOPIFY_SCOPES = [
  'read_products',         // Read product data
  'write_products',        // Update product metafields
  'read_orders',           // Read order data
  'write_orders',          // Update order tags/notes
  'read_inventory',        // Check inventory levels
  'write_inventory',       // Override inventory (if needed)
  'read_customers',        // Read customer data (for notifications)
  'read_fulfillments',     // Check fulfillment status
];
```

### GraphQL Queries

#### Get Products

```graphql
query getProducts($first: Int!, $after: String) {
  products(first: $first, after: $after) {
    edges {
      node {
        id
        title
        handle
        status
        description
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
      endCursor
    }
  }
}
```

#### Get Single Product

```graphql
query getProduct($id: ID!) {
  product(id: $id) {
    id
    title
    handle
    description
    featuredImage {
      url
    }
    variants(first: 100) {
      edges {
        node {
          id
          title
          price
          inventoryQuantity
        }
      }
    }
    metafields(first: 10, namespace: "prelaunch") {
      edges {
        node {
          key
          value
          type
        }
      }
    }
  }
}
```

### GraphQL Mutations

#### Enable Pre-Order (Update Metafield)

```graphql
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

# Variables
{
  "input": {
    "id": "gid://shopify/Product/123456",
    "metafields": [
      {
        "namespace": "prelaunch",
        "key": "enabled",
        "value": "true",
        "type": "boolean"
      },
      {
        "namespace": "prelaunch",
        "key": "button_text",
        "value": "Pre-Order Now",
        "type": "single_line_text_field"
      },
      {
        "namespace": "prelaunch",
        "key": "ship_date",
        "value": "2026-06-15",
        "type": "date"
      },
      {
        "namespace": "prelaunch",
        "key": "max_quantity",
        "value": "100",
        "type": "number_integer"
      }
    ]
  }
}
```

#### Update Order Tags

```graphql
mutation orderUpdate($input: OrderInput!) {
  orderUpdate(input: $input) {
    order {
      id
      tags
    }
    userErrors {
      field
      message
    }
  }
}

# Variables
{
  "input": {
    "id": "gid://shopify/Order/123456",
    "tags": ["pre-order"]
  }
}
```

#### Add Order Note

```graphql
mutation orderUpdate($input: OrderInput!) {
  orderUpdate(input: $input) {
    order {
      id
      note
    }
    userErrors {
      field
      message
    }
  }
}

# Variables
{
  "input": {
    "id": "gid://shopify/Order/123456",
    "note": "Pre-order: Expected to ship on June 15, 2026"
  }
}
```

### Rate Limiting Strategy

Shopify GraphQL Admin API limits:
- **40 requests per second per app per store**
- Use request batching and caching

```javascript
// app/services/shopify-rate-limiter.ts
import Bottleneck from 'bottleneck';

const limiter = new Bottleneck({
  reservoir: 40, // Start with 40 tokens
  reservoirRefreshAmount: 40,
  reservoirRefreshInterval: 1000, // Refill every second
  maxConcurrent: 5, // Max 5 concurrent requests
});

export async function makeShopifyRequest(request) {
  return limiter.schedule(() => request());
}
```

### Error Handling

```javascript
// app/services/shopify-error-handler.ts
export function handleShopifyError(error) {
  if (error.response?.errors) {
    // GraphQL errors
    const gqlErrors = error.response.errors;
    if (gqlErrors.some(e => e.message.includes('Throttled'))) {
      // Rate limited - retry with exponential backoff
      return { retry: true, delay: 2000 };
    }
    if (gqlErrors.some(e => e.message.includes('Not Found'))) {
      // Resource deleted
      return { retry: false, error: 'Resource not found' };
    }
  }
  
  if (error.response?.status === 401) {
    // Invalid access token - re-authenticate
    return { retry: false, error: 'Authentication required', reauth: true };
  }
  
  // Unknown error - log and fail
  console.error('Shopify API error:', error);
  return { retry: false, error: 'API request failed' };
}
```

---

## UI/UX Design

### Design System: Shopify Polaris

Use Shopify's official design system for consistency:

```bash
npm install @shopify/polaris @shopify/polaris-icons
```

### Key Components

**Dashboard Layout**

```jsx
import { Page, Layout, Card, ResourceList } from '@shopify/polaris';

export default function Dashboard() {
  return (
    <Page title="Pre-Orders Dashboard">
      <Layout>
        <Layout.Section>
          <Card title="Overview" sectioned>
            {/* Stats */}
          </Card>
        </Layout.Section>
        
        <Layout.Section>
          <Card title="Recent Pre-Orders">
            <ResourceList
              resourceName={{ singular: 'pre-order', plural: 'pre-orders' }}
              items={preOrders}
              renderItem={(item) => {
                // Render pre-order item
              }}
            />
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
```

**Enable Pre-Order Modal**

```jsx
import { Modal, FormLayout, TextField, Button } from '@shopify/polaris';

export default function EnablePreOrderModal({ open, onClose, product }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Enable Pre-Order"
      primaryAction={{
        content: 'Enable',
        onAction: handleSubmit,
      }}
      secondaryActions={[
        {
          content: 'Cancel',
          onAction: onClose,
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
          />
          
          <TextField
            label="Expected Ship Date"
            type="date"
            value={shipDate}
            onChange={setShipDate}
          />
          
          <TextField
            label="Max Quantity (Optional)"
            type="number"
            value={maxQuantity}
            onChange={setMaxQuantity}
            placeholder="Unlimited"
          />
        </FormLayout>
      </Modal.Section>
    </Modal>
  );
}
```

### Mobile Responsiveness

- Use Polaris responsive layout utilities
- Test on iOS Safari and Android Chrome
- Ensure touch targets are 44x44px minimum
- Use responsive font sizes

### Accessibility

- All buttons have accessible labels
- Form fields have associated labels
- Use semantic HTML
- Keyboard navigation works throughout
- Color contrast meets WCAG AA standards

---

## Testing Strategy

### Unit Tests (Vitest)

```javascript
// tests/services/preorder.test.ts
import { describe, it, expect } from 'vitest';
import { PreOrderService } from '~/services/preorder.server';

describe('PreOrderService', () => {
  it('should enable pre-order on product', async () => {
    const result = await PreOrderService.enable({
      shopId: 'test-shop',
      productId: 'gid://shopify/Product/123',
      config: {
        buttonText: 'Pre-Order Now',
        shipDate: '2026-06-15',
      },
    });
    
    expect(result.success).toBe(true);
    expect(result.product.isEnabled).toBe(true);
  });
  
  it('should validate max quantity', async () => {
    const result = await PreOrderService.enable({
      shopId: 'test-shop',
      productId: 'gid://shopify/Product/123',
      config: {
        maxQuantity: -1, // Invalid
      },
    });
    
    expect(result.success).toBe(false);
    expect(result.error).toContain('quantity');
  });
});
```

### Integration Tests

```javascript
// tests/api/products.test.ts
import { describe, it, expect } from 'vitest';
import { createRemixStub } from '@remix-run/testing';

describe('POST /api/products/:id/enable', () => {
  it('should enable pre-order via API', async () => {
    const response = await fetch('/api/products/123/enable', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token',
      },
      body: JSON.stringify({
        buttonText: 'Pre-Order Now',
        shipDate: '2026-06-15',
      }),
    });
    
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.success).toBe(true);
  });
});
```

### E2E Tests (Playwright)

```javascript
// tests/e2e/enable-preorder.spec.ts
import { test, expect } from '@playwright/test';

test('merchant can enable pre-order on product', async ({ page }) => {
  // Login
  await page.goto('/auth');
  // ... OAuth flow simulation
  
  // Navigate to products
  await page.goto('/app/products');
  
  // Click enable pre-order
  await page.click('[data-testid="enable-preorder-btn-123"]');
  
  // Fill modal
  await page.fill('[data-testid="button-text-input"]', 'Pre-Order Now');
  await page.fill('[data-testid="ship-date-input"]', '2026-06-15');
  
  // Submit
  await page.click('[data-testid="submit-btn"]');
  
  // Verify success toast
  await expect(page.locator('.Polaris-Toast')).toContainText('Pre-order enabled');
  
  // Verify badge shows
  await expect(page.locator('[data-testid="product-123-badge"]')).toContainText('Pre-Order Enabled');
});
```

---

## Deployment

### Vercel Deployment (Recommended)

**Why Vercel?**
- Official Shopify Remix app support
- Automatic HTTPS
- Edge network for fast global delivery
- Free tier includes 100GB bandwidth
- Serverless functions for API routes

**Step-by-Step**:

1. **Install Vercel CLI**
```bash
npm i -g vercel
```

2. **Login to Vercel**
```bash
vercel login
```

3. **Link Project**
```bash
vercel link
```

4. **Set Environment Variables**
```bash
vercel env add SHOPIFY_API_KEY
vercel env add SHOPIFY_API_SECRET
vercel env add DATABASE_URL
vercel env add REDIS_URL
vercel env add SESSION_SECRET
```

5. **Deploy**
```bash
vercel --prod
```

**vercel.json Configuration**:
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "build",
  "framework": "remix",
  "regions": ["iad1"],
  "env": {
    "NODE_VERSION": "24"
  },
  "functions": {
    "app/routes/webhooks/*.ts": {
      "maxDuration": 30
    }
  }
}
```

### Database Setup (Railway)

1. **Create Railway Project**
   - Visit railway.app
   - Create new project
   - Add PostgreSQL database

2. **Get Connection URL**
   - Copy DATABASE_URL from Railway dashboard

3. **Run Migrations**
```bash
DATABASE_URL="postgresql://..." npx prisma migrate deploy
```

### Redis Setup (Upstash)

1. **Create Upstash Database**
   - Visit upstash.com
   - Create Redis database (free tier)
   - Copy REDIS_URL

2. **Configure Session Storage**
```javascript
// app/lib/session.server.ts
import { createClient } from 'redis';

const redis = createClient({
  url: process.env.REDIS_URL,
});

await redis.connect();
```

### Environment Variables Checklist

```env
# Shopify
SHOPIFY_API_KEY=your_api_key
SHOPIFY_API_SECRET=your_api_secret
SHOPIFY_SCOPES=read_products,write_products,read_orders,write_orders

# Database
DATABASE_URL=postgresql://user:pass@host:5432/db

# Redis
REDIS_URL=redis://user:pass@host:6379

# Session
SESSION_SECRET=random_32_char_string

# App URL
APP_URL=https://prelaunch-app.vercel.app

# Sentry (optional)
SENTRY_DSN=https://...

# Email (optional)
RESEND_API_KEY=re_...
```

---

## App Store Submission

### Pre-Submission Checklist

- [ ] App works perfectly on development store
- [ ] All OAuth scopes are justified and minimal
- [ ] Privacy policy URL is live and accessible
- [ ] Terms of service URL is live
- [ ] Support email responds within 24 hours
- [ ] App icon uploaded (512x512px PNG, transparent background)
- [ ] 5+ screenshots uploaded (1280x800px)
- [ ] Short description written (< 120 characters)
- [ ] Long description written (500-1000 words)
- [ ] Pricing clearly stated
- [ ] Installation instructions provided
- [ ] App handles uninstallation gracefully (cleanup)
- [ ] GDPR webhooks implemented
- [ ] No console errors in browser
- [ ] No hardcoded secrets in code
- [ ] App runs in production environment
- [ ] Load testing completed (handles 100+ concurrent users)

### App Listing Content

**Short Description** (115 chars):
> Enable pre-orders in 3 clicks. Sell out-of-stock products. Increase revenue. Simple, transparent pricing.

**Long Description**:

```markdown
# Sell Before You Stock: Accept Pre-Orders Effortlessly

PreLaunch lets you accept pre-orders on out-of-stock or upcoming products with zero complexity.

## Why Merchants Love PreLaunch

✅ **3-Click Setup** - Enable pre-orders on any product in seconds  
✅ **Automatic Order Tagging** - Pre-orders are tagged for easy filtering  
✅ **Customizable Button** - Match your brand voice  
✅ **Expected Ship Dates** - Show customers when items will arrive  
✅ **No Hidden Fees** - Transparent, flat monthly pricing  
✅ **Beautiful Dashboard** - Manage all pre-orders in one place  

## Perfect For

- **Fashion Brands**: Sell seasonal collections before they arrive
- **Electronics Stores**: Accept pre-orders for new product launches
- **Handmade Sellers**: Offer made-to-order items
- **Book Publishers**: Build buzz before release dates
- **Limited Editions**: Gauge demand and prevent overselling

## Features

**Free Plan (0/month)**
- 10 pre-orders per month
- Custom button text
- Expected ship dates
- Automatic order tagging
- Email notifications

**Starter Plan ($14.99/month)**
- 100 pre-orders per month
- Everything in Free
- Priority support

**Pro Plan ($29.99/month)**
- Unlimited pre-orders
- Everything in Starter
- Advanced analytics
- Bulk actions

## How It Works

1. Install PreLaunch
2. Select a product and click "Enable Pre-Order"
3. Customize button text and ship date
4. Customers can now pre-order even when inventory is zero!

## Support

We respond to all support emails within 24 hours. Email: support@prelaunch-app.com

## Privacy

We respect your data. Read our privacy policy at prelaunch-app.com/privacy
```

### Screenshot Ideas

1. **Dashboard Overview** - Show stats, charts, recent pre-orders
2. **Product List** - Products with pre-order badges
3. **Enable Pre-Order Modal** - Configuration form
4. **Storefront Button** - Pre-order button on product page (mobile + desktop)
5. **Pre-Order Management** - List of pre-orders with filters
6. **Settings Page** - Customization options

### Submission Process

1. **Log into Shopify Partners**
2. **Select Your App**
3. **Click "App Listings" tab**
4. **Fill in all required fields**
5. **Upload assets (icon, screenshots)**
6. **Submit for Review**
7. **Wait 3-10 business days**
8. **Respond to any reviewer questions promptly**

### Common Rejection Reasons

- Missing privacy policy or terms
- OAuth scopes not justified
- App crashes during review
- Poor screenshot quality
- Unclear description
- Support email doesn't work

**Tip**: Test your app submission on a brand new development store (not the one you've been using) to catch any edge cases.

---

## Marketing & Launch

### Pre-Launch (Days -30 to 0)

- [ ] Create landing page (prelaunch-app.com)
- [ ] Set up support email + auto-responder
- [ ] Build email list (offer 50% off launch discount)
- [ ] Create Twitter account (@PreLaunchApp)
- [ ] Join Shopify Partners communities
- [ ] Write 3 blog posts (SEO):
  - "How to Accept Pre-Orders on Shopify"
  - "Best Pre-Order Strategies for Fashion Brands"
  - "Pre-Order vs Backorder: What's the Difference?"

### Launch Day

- [ ] Submit to Shopify App Store
- [ ] Post on Twitter with demo video
- [ ] Post in r/shopify subreddit
- [ ] Post in Indie Hackers
- [ ] Email your list (if any)
- [ ] Post in Shopify Partners Slack/Discord
- [ ] Reach out to 10 Shopify theme developers (partnership)
- [ ] Reach out to 5 Shopify YouTubers (review request)

### Week 1 Post-Launch

- [ ] Monitor reviews and respond within 4 hours
- [ ] Fix any bugs reported immediately
- [ ] Ask first 10 users for feedback call (20 min each)
- [ ] Create case study from happy user
- [ ] Post case study on Twitter + LinkedIn
- [ ] Update app listing based on feedback

### Month 1-3 Growth

- [ ] SEO: Write 2 blog posts per week
- [ ] Paid ads: Google Ads ("shopify pre-order app")
- [ ] Partnerships: Reach out to complementary apps
- [ ] Content marketing: Create YouTube tutorials
- [ ] Email drip campaign for free users (convert to paid)
- [ ] Run limited-time discount (25% off for first month)

### Channels to Focus On

1. **SEO** (Long-term, free traffic)
   - "shopify pre-order app"
   - "how to sell pre-orders on shopify"
   - "best pre-order apps shopify"

2. **App Store Optimization**
   - Use keywords in title and description
   - Get 5-star reviews (ask happy users)
   - Respond to all reviews

3. **Content Marketing**
   - Blog posts (2/week)
   - YouTube tutorials
   - Twitter tips and tricks

4. **Paid Ads** (Month 3+, once product-market fit)
   - Google Ads
   - Facebook Ads targeting e-commerce store owners

5. **Partnerships**
   - Shopify theme developers (bundle pre-installs)
   - Complementary apps (cross-promotion)
   - Shopify Plus partners (enterprise sales)

---

## Revenue Model

### Pricing Strategy

**Free Tier** (Lead Magnet)
- $0/month
- 10 pre-orders/month
- Core features included
- **Goal**: Get users to try, convert to paid once limit hit

**Starter Tier** (Sweet Spot)
- $14.99/month
- 100 pre-orders/month
- All features
- **Goal**: Target small-medium stores

**Pro Tier** (No Limits)
- $29.99/month
- Unlimited pre-orders
- Priority support
- Advanced analytics
- **Goal**: High-volume stores and power users

### Revenue Projections

**Conservative Scenario (60% paid conversion)**:

| Month | Free Users | Paid Users | Avg ARPU | MRR | Churn |
|-------|------------|------------|----------|-----|-------|
| 1 | 10 | 6 | $15 | $90 | 10% |
| 2 | 25 | 15 | $16 | $240 | 10% |
| 3 | 50 | 30 | $18 | $540 | 8% |
| 6 | 150 | 90 | $20 | $1,800 | 8% |
| 12 | 400 | 240 | $22 | $5,280 | 7% |

**Optimistic Scenario (70% paid conversion)**:

| Month | Free Users | Paid Users | Avg ARPU | MRR | Churn |
|-------|------------|------------|----------|-----|-------|
| 1 | 15 | 10 | $15 | $150 | 10% |
| 2 | 35 | 25 | $17 | $425 | 9% |
| 3 | 70 | 49 | $19 | $931 | 8% |
| 6 | 250 | 175 | $23 | $4,025 | 7% |
| 12 | 600 | 420 | $25 | $10,500 | 6% |

### Cost Structure

**Fixed Costs** (Monthly):
- Vercel hosting: $0-20 (free tier covers ~100 users)
- Database (Railway): $0-5 (free tier)
- Redis (Upstash): $0 (free tier)
- Domain: $1 (prelaunch-app.com)
- **Total Fixed**: ~$5-25/month

**Variable Costs** (Per User):
- Email sending (Resend): ~$0.10/user/month
- Sentry error tracking: ~$0.05/user/month
- **Total Variable**: ~$0.15/user/month

**Example at 100 Paid Users**:
- MRR: $2,000
- Fixed costs: $25
- Variable costs: $15
- **Net profit**: $1,960 (98% margin!)

### Break-Even Analysis

**Break-even**: 2-3 paid users (~$30 MRR)  
**Profitable after**: Month 1  
**ROI**: 3 weeks of development = ~120 hours  
- At $1,800 MRR (month 6): **$15/hour effective rate**
- At $5,280 MRR (month 12): **$44/hour effective rate**
- Ongoing passive income after that!

---

## Maintenance & Support

### Weekly Maintenance Tasks

- [ ] Monitor error logs (Sentry)
- [ ] Check app performance (Vercel analytics)
- [ ] Respond to support emails (< 24hr response time)
- [ ] Review and respond to App Store reviews
- [ ] Check for Shopify API deprecations
- [ ] Update dependencies (security patches)

### Monthly Maintenance

- [ ] Analyze usage metrics (installs, conversions, churn)
- [ ] User feedback review (identify patterns)
- [ ] Feature prioritization (what to build next)
- [ ] Competitive analysis (new apps launched?)
- [ ] Content marketing (2-4 blog posts)
- [ ] Financial review (MRR growth, costs)

### Support Strategy

**Response Time Goals**:
- Critical bugs: < 4 hours
- General questions: < 24 hours
- Feature requests: < 48 hours

**Support Channels**:
- Email: support@prelaunch-app.com
- In-app chat (add Intercom in Month 3+)
- Help center: prelaunch-app.com/support
- Video tutorials: YouTube channel

**Common Support Questions** (prepare FAQ):
1. How do I enable pre-orders?
2. Will this work with my theme?
3. How do I change the button text?
4. Can I set different ship dates for different products?
5. What happens when the product is back in stock?
6. How do I upgrade my plan?
7. Can I export my pre-orders?
8. Does this work with variants (size, color)?

### Scaling Plan

**At 500 Users**:
- Upgrade Vercel plan ($20/month)
- Upgrade Railway database ($10/month)
- Hire part-time support person ($500/month)

**At 1,000 Users**:
- Upgrade Redis plan ($10/month)
- Add performance monitoring (New Relic)
- Consider hiring developer for new features

**At 5,000 Users**:
- Dedicated infrastructure (AWS/GCP)
- Full-time support team
- Full-time developer
- Professional accountant

---

## Success Metrics

### Key Performance Indicators (KPIs)

**Product Metrics**:
- **Install Rate**: Target 50+ installs/month by Month 3
- **Activation Rate**: 80%+ (merchant enables first pre-order within 24hrs)
- **Free-to-Paid Conversion**: 60%+ within 30 days
- **Monthly Churn**: < 8%
- **Net Revenue Retention**: > 100% (users upgrade plans)

**Financial Metrics**:
- **MRR Growth Rate**: 20%+ month-over-month
- **Customer Acquisition Cost (CAC)**: < $30
- **Lifetime Value (LTV)**: > $300 (LTV:CAC = 10:1)
- **Gross Margin**: > 95%

**Engagement Metrics**:
- **Daily Active Users**: 40%+ of total users
- **Pre-Orders Created Per User**: > 5/month
- **Time to First Pre-Order**: < 10 minutes
- **Support Ticket Rate**: < 10% of users/month

### Monthly Review Template

```markdown
# PreLaunch Monthly Review - [Month Year]

## 📊 Key Metrics
- Total Installs: [X] (+Y% MoM)
- Active Shops: [X] (+Y% MoM)
- MRR: $[X] (+Y% MoM)
- Churn: [X]%
- Avg ARPU: $[X]

## 💰 Revenue Breakdown
- Free tier: [X] users
- Starter tier ($14.99): [X] users = $[X]
- Pro tier ($29.99): [X] users = $[X]

## 📈 Growth Insights
- Top acquisition channel: [Channel]
- Highest converting feature: [Feature]
- Most requested feature: [Feature]

## 🐛 Issues & Bugs
- Critical bugs fixed: [X]
- Open bugs: [X]
- Average resolution time: [X] hours

## 📋 Next Month Goals
- [ ] Goal 1
- [ ] Goal 2
- [ ] Goal 3
```

---

## Next Steps

**You're ready to build!** Here's your immediate action plan:

### This Week:
1. Create Shopify Partners account
2. Create development store
3. Initialize Remix app with Shopify CLI
4. Set up database and Redis
5. Implement OAuth flow

### Week 2:
6. Build admin dashboard
7. Implement enable/disable pre-order
8. Create theme extension

### Week 3:
9. Add billing integration
10. Polish UI and test thoroughly
11. Submit to App Store

### After Approval:
12. Launch marketing campaign
13. Get first 10 users
14. Iterate based on feedback

---

**Let's build this! 🚀**

Ready to start coding? Reply with "Let's build Day 1" and I'll guide you through the first day's tasks step-by-step.
