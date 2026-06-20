# PreLaunch - Shopify Pre-Order Manager App

## Project Summary
Shopify embedded app that enables merchants to accept pre-orders on out-of-stock or upcoming products. Built with Remix + Shopify App Remix framework.

## Tech Stack
- **Framework**: Remix 2.16 + @shopify/shopify-app-remix 4.1
- **UI**: Shopify Polaris 12, Recharts for charts
- **Database**: PostgreSQL via Supabase, Prisma ORM 6.2
- **Validation**: Zod 4.4
- **Rate Limiting**: Bottleneck
- **Email**: Resend API
- **API**: Shopify GraphQL Admin API (2025-01)
- **Build**: Vite 6, TypeScript
- **Hosting**: Vercel (configured with vercel.json)

## Architecture
- `app/routes/` - Remix routes (SSR pages + API endpoints)
- `app/services/` - Business logic (preorder, shopify-api, analytics, email, billing)
- `app/lib/` - Utilities (shop helpers, validators, cache, rate-limit)
- `app/components/` - Shared UI components (ErrorBoundaryCard)
- `extensions/prelaunch-theme/` - Shopify Theme App Extension (pre-order button block)
- `prisma/` - Database schema and migrations

## Key Patterns
- Server-side code uses `.server.ts` suffix (Remix convention)
- Shared code (used by both client & server) uses plain `.ts` (e.g. `app/lib/plans.ts`)
- Authentication via `authenticate.admin(request)` from shopify.server.ts
- Webhooks via `authenticate.webhook(request)` + `unauthenticated.admin(shop)` for API calls
- Database access via `prisma` singleton from db.server.ts
- Shop records created/fetched via `getOrCreateShop()` helper
- Pre-order config stored in both DB and Shopify product metafields (namespace: "prelaunch")
- Inventory policy set to CONTINUE on variants when pre-order enabled
- Order auto-tagging + notes via GraphQL Admin API in webhook handler
- Billing via Shopify GraphQL AppSubscription mutations
- Email notifications via Resend (falls back to logging if no API key)
- In-memory cache (30s TTL) on dashboard queries, invalidated on new pre-orders
- Rate limiting on cron endpoints (2 calls/hour max)
- Retry with exponential backoff for Shopify API throttling (`app/lib/retry.server.ts`)

## Commands
```bash
npm run dev          # Start development (shopify app dev)
npm run build        # Production build
npm run test         # Run unit tests (Vitest)
npm run test:watch   # Run tests in watch mode
npm run setup        # Generate Prisma + run migrations
npm run lint         # ESLint
npm run deploy       # Deploy to Shopify Partner Dashboard
```

## Testing
- **Framework**: Vitest 4.1 + happy-dom + @testing-library
- **Config**: `vitest.config.ts` (separate from vite.config.ts to avoid Remix plugin conflicts)
- **Setup**: `test/setup.ts` imports jest-dom matchers
- **Mocks**: `test/mocks/db.server.ts` provides Prisma mock
- **Test files**: Co-located with source as `*.test.ts`
- Tests cover: Zod validators, billing plans, shop usage limits, email service, cache, rate limiter, retry logic
- **57 tests** across 7 test files, all passing

## Routes
### Admin (authenticated, embedded)
- `/app` → Dashboard with analytics (redirects to onboarding if new)
- `/app/products` → Product list, enable/disable pre-orders
- `/app/pre-orders` → Order management, ship/cancel/export
- `/app/settings` → Shop preferences
- `/app/billing` → Plan management, upgrade/downgrade
- `/app/onboarding` → 3-step setup wizard for new merchants

### Public (unauthenticated)
- `/` → Landing page
- `/privacy` → Privacy policy
- `/terms` → Terms of service
- `/support` → FAQ and support info

### API
- `/api/cron/ship-date-reminders` → Daily cron for email reminders

### Webhooks
- `/webhooks/orders/create` → Detect pre-orders, tag order, add note, notify merchant
- `/webhooks/orders/updated` → Sync fulfillment/financial status
- `/webhooks/app/uninstalled` → Cleanup shop data
- GDPR compliance webhooks

## Database
- Uses Prisma with PostgreSQL (Supabase)
- Migrations in prisma/migrations/
- Key models: Shop, ShopSettings, PreOrderProduct, PreOrderOrder, WebhookLog, BillingEvent

## Shopify Integration
- OAuth scopes: read_products, write_products, read_orders, write_orders, read_inventory, write_inventory, read_customers, read_fulfillments
- Metafield namespace: "prelaunch" (keys: enabled, button_text, ship_date, max_quantity, message)
- Webhooks: orders/create, orders/updated, app/uninstalled, app/scopes_update, GDPR compliance
- Theme App Extension: `extensions/prelaunch-theme/` (Liquid block + CSS + JS)

## Pricing Plans
- Free: 10 pre-orders/month
- Starter ($14.99/mo): 100 pre-orders/month
- Pro ($29.99/mo): Unlimited

## Graphify
Knowledge graph available in `graphify-out/`. Run `/graphify --update` after changes to refresh.
- `graphify-out/graph.html` - Interactive visualization
- `graphify-out/graph.json` - Raw graph data
- `graphify-out/GRAPH_REPORT.md` - Architecture report
