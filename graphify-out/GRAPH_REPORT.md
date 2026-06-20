# Graph Report - .  (2026-06-18)

## Corpus Check
- Corpus is ~31,767 words - fits in a single context window. You may not need a graph.

## Summary
- 297 nodes · 374 edges · 28 communities (22 shown, 6 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Pre-Order & Product Management|Pre-Order & Product Management]]
- [[_COMMUNITY_Dashboard & Analytics|Dashboard & Analytics]]
- [[_COMMUNITY_App Core & Webhooks|App Core & Webhooks]]
- [[_COMMUNITY_Billing & Subscriptions|Billing & Subscriptions]]
- [[_COMMUNITY_Email Notifications|Email Notifications]]
- [[_COMMUNITY_Theme Extension|Theme Extension]]
- [[_COMMUNITY_Public Pages|Public Pages]]
- [[_COMMUNITY_Build Config|Build Config]]
- [[_COMMUNITY_CICD Workflows|CI/CD Workflows]]
- [[_COMMUNITY_Shopify Config|Shopify Config]]
- [[_COMMUNITY_Auth & Login|Auth & Login]]
- [[_COMMUNITY_Cron Jobs|Cron Jobs]]
- [[_COMMUNITY_Database Schema|Database Schema]]
- [[_COMMUNITY_GraphQL Config|GraphQL Config]]
- [[_COMMUNITY_Root Layout|Root Layout]]
- [[_COMMUNITY_Entry Server|Entry Server]]
- [[_COMMUNITY_Routes Config|Routes Config]]
- [[_COMMUNITY_Type Definitions|Type Definitions]]
- [[_COMMUNITY_Package Workspaces|Package Workspaces]]
- [[_COMMUNITY_Community Standards|Community Standards]]
- [[_COMMUNITY_Issue Templates|Issue Templates]]

## God Nodes (most connected - your core abstractions)
1. `getOrCreateShop()` - 20 edges
2. `compilerOptions` - 17 edges
3. `scripts` - 16 edges
4. `PreLaunchPreOrder` - 13 edges
5. `preorder_button` - 11 edges
6. `resolutions` - 6 edges
7. `overrides` - 6 edges
8. `cancelSubscription()` - 6 edges
9. `createSubscription()` - 5 edges
10. `getActiveSubscription()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `handleRequest()` --calls--> `isbot`  [INFERRED]
  app/entry.server.tsx → package.json
- `action()` --calls--> `getOrCreateShop()`  [EXTRACTED]
  app/routes/app.onboarding.tsx → app/lib/shop.server.ts
- `action()` --calls--> `getOrCreateShop()`  [EXTRACTED]
  app/routes/app.products.tsx → app/lib/shop.server.ts
- `loader()` --calls--> `getOrCreateShop()`  [EXTRACTED]
  app/routes/app.billing.callback.tsx → app/lib/shop.server.ts
- `loader()` --calls--> `getOrCreateShop()`  [EXTRACTED]
  app/routes/app.billing.tsx → app/lib/shop.server.ts

## Communities (28 total, 6 thin omitted)

### Community 0 - "Pre-Order & Product Management"
Cohesion: 0.09
Nodes (23): BulkDisableInput, bulkDisableSchema, BulkEnableInput, bulkEnableSchema, EnablePreOrderInput, enablePreOrderSchema, ShopSettingsInput, shopSettingsSchema (+15 more)

### Community 1 - "Dashboard & Analytics"
Cohesion: 0.11
Nodes (13): getOrCreateShop(), Dashboard(), formatCurrency(), loader(), action(), loader(), action(), loader() (+5 more)

### Community 3 - "Billing & Subscriptions"
Cohesion: 0.09
Nodes (22): handleRequest(), dependencies, bottleneck, isbot, prisma, @prisma/client, react, react-dom (+14 more)

### Community 4 - "Email Notifications"
Cohesion: 0.10
Nodes (20): engines, node, name, overrides, @graphql-codegen/client-preset, @graphql-codegen/typescript-operations, @graphql-tools/url-loader, minimatch (+12 more)

### Community 5 - "Theme Extension"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, allowSyntheticDefaultImports, baseUrl, forceConsistentCasingInFileNames, isolatedModules, jsx, lib (+10 more)

### Community 6 - "Public Pages"
Cohesion: 0.24
Nodes (13): action(), loader(), loader(), ActiveSubscription, cancelSubscription(), createSubscription(), getActiveSubscription(), handleBillingCallback() (+5 more)

### Community 8 - "CI/CD Workflows"
Cohesion: 0.12
Nodes (16): scripts, build, config:link, config:use, deploy, dev, docker-start, env (+8 more)

### Community 9 - "Shopify Config"
Cohesion: 0.15
Nodes (13): devDependencies, eslint, eslint-config-prettier, prettier, @remix-run/eslint-config, @remix-run/route-config, @shopify/api-codegen-preset, @types/eslint (+5 more)

### Community 10 - "Auth & Login"
Cohesion: 0.15
Nodes (12): maxDuration, maxDuration, buildCommand, crons, env, NODE_VERSION, framework, functions (+4 more)

### Community 11 - "Cron Jobs"
Cohesion: 0.24
Nodes (7): incrementPreOrderCount(), action(), loader(), verifyCronSecret(), action(), EmailOptions, EmailService

### Community 12 - "Database Schema"
Cohesion: 0.17
Nodes (11): preorder_button, added_to_cart, adding_to_cart, badge_text, default_button_text, expected_ship_date, line_item_property_label, line_item_property_value (+3 more)

### Community 13 - "GraphQL Config"
Cohesion: 0.43
Nodes (3): LoginErrorMessage, action(), loader()

### Community 14 - "Root Layout"
Cohesion: 0.29
Nodes (6): author, description, license, name, private, version

### Community 15 - "Entry Server"
Cohesion: 0.40
Nodes (4): servers, shopify-dev-mcp, args, command

### Community 17 - "Type Definitions"
Cohesion: 0.50
Nodes (3): handle, modules, name

## Knowledge Gaps
- **134 isolated node(s):** `config`, `name`, `private`, `build`, `dev` (+129 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `dependencies` connect `Billing & Subscriptions` to `Email Notifications`?**
  _High betweenness centrality (0.226) - this node is a cross-community bridge._
- **What connects `config`, `name`, `private` to the rest of the system?**
  _134 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Pre-Order & Product Management` be split into smaller, more focused modules?**
  _Cohesion score 0.08522727272727272 - nodes in this community are weakly interconnected._
- **Should `Dashboard & Analytics` be split into smaller, more focused modules?**
  _Cohesion score 0.10826210826210826 - nodes in this community are weakly interconnected._
- **Should `App Core & Webhooks` be split into smaller, more focused modules?**
  _Cohesion score 0.08831908831908832 - nodes in this community are weakly interconnected._
- **Should `Billing & Subscriptions` be split into smaller, more focused modules?**
  _Cohesion score 0.08695652173913043 - nodes in this community are weakly interconnected._
- **Should `Email Notifications` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._