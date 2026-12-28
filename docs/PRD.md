# GramKala — Product Requirements Document

**Version:** 1.0 (MVP)
**Status:** In build — Phase 1 demo
**Context:** College Project-Based Learning (PBL), 8-week timeline
**Working name:** GramKala (placeholder)

---

## 1. Problem statement

Rural women who make handicrafts, art, handloom, pottery, jewellery and natural products usually depend on local buyers or middlemen. They rarely have a direct digital storefront, and existing marketplaces are built for large sellers: onboarding is English-first, commission and payment rules are opaque, and there is no space to tell the maker's story.

**Buyers**, on the other hand, want authentic handmade products and are willing to pay fairly — but have no trustworthy way to discover and buy directly from rural artisans.

## 2. Vision

> A trust-first, mobile-friendly marketplace where rural women artisans can list and sell handmade products directly to buyers, with simple onboarding, transparent earnings and a story behind every product.

**Goals**
- Let an artisan create a shop and publish products without technical help.
- Let a buyer discover, compare, order and review handmade products across multiple artisans in one checkout.
- Give the platform admin a simple way to verify artisans, moderate listings and track commission.
- Demonstrate a complete, working multi-vendor order lifecycle for the PBL evaluation.

**Non-goals for MVP**
- Real payment settlement, payouts or refunds.
- Live shipping-carrier integration and tracking.
- Chat, native mobile apps, recommendations, ads or subscriptions.

## 3. Users and personas

| Role | Representative persona | Needs |
|---|---|---|
| **Buyer** | Kavya, 29, Pune. Buys gifts and home decor online. | Authentic products, clear price and delivery info, maker story, easy checkout, order updates. |
| **Artisan / Seller** | Lakshmi, 41, Patnagarh (Odisha). Weaves Sambalpuri handloom. | Simple English/icon-led onboarding, easy product listing, clear order list, knowing exactly how much she earns. |
| **Admin** | Ananya, platform coordinator. | Verify artisans, approve products, monitor orders, see commission and platform activity. |

Future personas (not in MVP): field volunteers who assist artisan onboarding, and logistics partners.

## 4. Value proposition

- **For artisans:** zero listing fee, direct access to buyers, transparent 10% commission shown before every order is fulfilled, and a shop page with their story.
- **For buyers:** curated handmade products from verified women artisans, fair pricing, COD or demo UPI, and the ability to buy from multiple artisans in one order.
- **For the platform:** a verification and moderation workflow that keeps low-quality or fraudulent listings out.

## 5. MVP scope

### 5.1 Buyer features
- Browse home page with crafts, featured products and featured artisans.
- Search products by title/description, filter by category, sort by newest/price/rating.
- View product detail: images, price, stock, description, verified artisan card, ratings and reviews.
- View artisan profile with story, location, craft and all published products.
- Add products to cart, update quantity, remove items.
- Checkout using a saved or new address with **Cash on Delivery** or **Demo UPI** (clearly labelled; no real money).
- View order history and per-seller order status.
- Submit one review per delivered item.

### 5.2 Artisan features
- Register as an artisan; account stays pending until admin verification.
- After approval, edit shop profile (name, craft, location, story, photo).
- Create, edit and (optionally) archive products with a compressed photo.
- Products go to the admin moderation queue before appearing publicly.
- View only their own sub-orders, buyer shipping address, items and totals.
- Advance sub-order status: `pending → accepted → packed → shipped → delivered`; cancel before shipping.
- View earnings summary: gross sales, platform commission, net earnings per sub-order.

### 5.3 Admin features
- Dashboard with GMV, platform commission, orders, buyers, approved sellers and pending queues.
- Approve or reject artisan applications.
- Approve or reject pending products; view all products.
- View all orders with their sub-orders, payment mode and commission.
- View and add categories.

### 5.4 Roles and permissions

| Capability | Buyer | Artisan (approved) | Admin |
|---|---|---|---|
| Browse catalog, artisans, reviews | Yes | Yes | Yes |
| Add to cart / checkout | Yes | No | No |
| Open own orders and review delivered items | Yes | No | No |
| Apply as artisan | On signup | — | — |
| Manage own shop and products | No | Yes | No |
| Update own sub-order status | No | Yes | No |
| Verify artisans / moderate products | No | No | Yes |
| See platform-wide orders and commission | No | No | Yes |

## 6. Key user flows

### 6.1 Artisan onboarding and listing
1. Visitor signs up as an artisan with name, email, password, shop name, craft and state.
2. Account and shop are created with `pending` verification.
3. Admin reviews the shop on `/admin/sellers` and approves it.
4. Artisan signs in, opens **Seller → Products → Add product**, uploads a photo, sets price, stock and description.
5. Product is saved as `pending`; admin approves it on `/admin/products`.
6. Product appears in the public catalog and the artisan's shop page.

### 6.2 Buyer purchase
1. Buyer signs in, adds products from one or more artisans to the cart.
2. On checkout, buyer selects/adds an address and chooses COD or Demo UPI.
3. One server-side transaction validates stock and prices, creates **one order** and **one sub-order per seller**, creates items, decrements stock, clears the cart.
4. Shipping is calculated per seller: flat ₹49, free if that seller's item subtotal is ₹999 or more.
5. Buyer is redirected to the order detail page and can track each sub-order separately.

### 6.3 Fulfilment and review
1. Each artisan sees only their own sub-order and advances it: accept → pack → ship → deliver.
2. Cancelling before `shipped` restores stock and marks the sub-order cancelled.
3. When a sub-order is delivered, its items show a **Write a review** form on the buyer's order page.
4. Submitted reviews appear on the product page and artisan page; each delivered item can be reviewed once.

## 7. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Users can sign up and sign in as buyer or artisan; seeded demo accounts exist for buyer, artisan and admin. | Must |
| FR-02 | Artisan accounts stay pending until approved; pending artisans cannot publish products. | Must |
| FR-03 | Public catalog shows only approved products of approved sellers. | Must |
| FR-04 | Search, category filter and sort work together on `/products`. | Must |
| FR-05 | Cart supports add, quantity update, remove, and per-seller shipping calculation. | Must |
| FR-06 | Checkout requires a valid buyer address and creates orders atomically. | Must |
| FR-07 | Order totals are always recomputed server-side. | Must |
| FR-08 | One order splits into one sub-order per seller with commission and shipping snapshotted. | Must |
| FR-09 | Sellers can advance or cancel (before shipping) their own sub-orders only. | Must |
| FR-10 | Buyers can review each delivered item once (rating 1–5 + text). | Must |
| FR-11 | Admin can approve/reject sellers and products, and add categories. | Must |
| FR-12 | Seller earnings view shows gross, 10% commission and net per sub-order. | Must |
| FR-13 | Product images are compressed in the browser before upload. | Should |
| FR-14 | Hindi UI toggle, PWA install, Razorpay test mode, wishlist. | Could (stretch) |

## 8. Non-functional requirements

- **Mobile-first:** usable from 360 px width; tap targets at least 44 px; sticky checkout/summary actions on small screens.
- **Accessible:** semantic headings, labelled form fields, visible focus rings, WCAG AA colour contrast, meaningful alt text, keyboard-operable menus, reduced-motion support.
- **Low-bandwidth friendly:** compressed images, lazy-loaded below-the-fold images, no heavy animation libraries.
- **Trust and safety:** server-side validation for every action; role checks on every seller/admin page and mutation; ownership checks on addresses, sub-orders and reviews; no client-supplied prices or totals trusted.
- **Money:** all amounts stored as integer paise; displayed in INR with Indian digit grouping.
- **Transparency:** demo payments are labelled "no real money is charged" at checkout and in order views.
- **Performance:** catalog pages should render in under 2 s on a local dev machine with the seeded dataset.

## 9. Data model (logical)

```
users (id, name, email, password_hash, role, created_at)
sessions (token, user_id, expires_at)
sellers (id, user_id, shop_name, slug, craft_type, village, district, state,
         story, photo_url, verification_status, verified_at)
categories (id, name, slug, emoji, description, image_url, sort_order)
products (id, seller_id, category_id, title, slug, description,
          price_paise, mrp_paise, stock, image_url, status, created_at, updated_at)
cart_items (user_id, product_id, quantity)
addresses (id, user_id, label, full_name, phone, line1, line2, city, state, pincode, is_default)
orders (id, order_number, buyer_id, subtotal_paise, shipping_total_paise, total_paise,
        payment_method, payment_status, address_json, created_at)
sub_orders (id, order_id, seller_id, status, subtotal_paise, shipping_fee_paise,
            commission_paise, seller_earning_paise, created_at, updated_at)
order_items (id, sub_order_id, product_id, title_snapshot, image_snapshot,
             unit_price_paise, quantity, line_total_paise)
reviews (id, order_item_id UNIQUE, product_id, buyer_id, rating, body, created_at)
settings (key, value)
```

**Status values**
- `sellers.verification_status`: `pending | approved | rejected`
- `products.status`: `pending | approved | rejected | archived`
- `sub_orders.status`: `pending | accepted | packed | shipped | delivered | cancelled`
- `orders.payment_method`: `cod | demo_upi`
- `orders.payment_status`: `pending | paid`

**Derived order status:** all sub-orders cancelled → `cancelled`; all delivered → `delivered`; any shipped/delivered → `in_transit`; otherwise → `processing`.

## 10. Architecture

### 10.1 Target/production architecture (agreed stack)

- **Next.js App Router + TypeScript + Tailwind CSS**, Server Components for reads and Server Actions for mutations.
- **Supabase Postgres** with SQL migrations in `supabase/migrations/`, Row Level Security by role, and a `place_order` RPC that performs the multi-seller order transaction.
- **Supabase Auth** (`@supabase/ssr`) with email/password for the demo; phone OTP is future scope.
- **Supabase Storage** for product and shop images (browser-compressed before upload).
- **Vercel** for hosting.

### 10.2 Current build phase (Phase 1 demo adapter)

No Supabase project credentials are available in the build environment yet, so the working demo runs against a local **SQLite** database (`node:sqlite`, Node 24 built-in) stored at `.data/gramkala.db` and seeded automatically on first run. It implements the same schema, roles, transactions and business rules described in this PRD. Auth uses HTTP-only session cookies with scrypt-hashed passwords.

The Supabase migration is the next integration step; until then the demo adapter is the executable reference for behaviour. Nothing in the storefront depends on external services.

### 10.3 Money and fee rules

- Flat shipping: **₹49 per seller**; **free** when that seller's item subtotal in the order is **₹999 or more**.
- Platform commission: **10%** of each sub-order's item subtotal, rounded to the nearest paise.
- Seller earning per sub-order: `subtotal − commission` (shipping is passed through, not commissionable).
- Commission and shipping are snapshotted on each sub-order when the order is placed.

## 11. Success metrics (PBL evaluation)

- End-to-end demo script completes without manual database edits: admin approves → artisan lists → buyer orders from 2 artisans → order splits → each artisan fulfils → buyer reviews.
- At least 15 seeded products across 6 categories and 5 approved artisans from different states, plus 1 pending artisan application for the admin demo.
- Seller A cannot view or modify Seller B's products, orders or earnings; buyer cannot access another buyer's order; non-admin cannot open `/admin`.
- `npm run lint`, `npm run typecheck` and `npm run build` pass.
- Report/PRD includes problem framing, diagrams, test cases and future scope (SDG 5, 8, 10).

## 12. Milestones

| Week | Outcome |
|---|---|
| 1 | PRD, wireframes, schema, project scaffold, seeded demo data, home page |
| 2 | Auth, roles, route guards, storefront listing/search/product/artisan pages |
| 3 | Seller onboarding + admin verification, product CRUD with image upload |
| 4 | Cart, addresses, checkout, atomic order placement |
| 5 | Seller order pipeline, earnings, admin orders and commission |
| 6 | Reviews, dashboards polish, responsive/accessibility pass, Hindi toggle (stretch) |
| 7 | Supabase adapter/RPC integration, security/RLS checks, PWA (stretch) |
| 8 | Testing, final deploy, report, PPT, demo video, buffer |

## 13. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Menu/feature scope creep | PRD scope is frozen; stretch items are explicitly separate. |
| Price/stock tampering | Server actions recompute all totals and validate stock inside a transaction. |
| Cross-seller data leakage | Every seller query filters by the logged-in seller's id; tested during QA. |
| Demo payment mistaken for real | "Demo" labels at checkout, in order summaries, in the footer and README. |
| Image upload size / slow pages | Client-side canvas compression to JPEG before submit; lazy loading. |
| Supabase integration slips | Local demo adapter guarantees a working evaluation build; Supabase migration is additive. |
| Free-tier project pausing before demo | Wake Supabase project 24 hours before the presentation. |

## 14. Open decisions / future scope

- Real phone OTP login and Hindi UI (with voice onboarding) for low-literacy users.
- Razorpay test-mode payments and verified webhooks; real payouts after compliance.
- Shipping partner integration with tracking and returns.
- Assisted onboarding by field volunteers; offline-friendly PWA.
- Product multi-image galleries and richer seller analytics.
- Impact dashboard: artisan income, repeat buyers, regional craft coverage.
