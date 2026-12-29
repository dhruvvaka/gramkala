# AGENTS.md — GramKala (Rural Artisan Marketplace)

## Current state (as of 2026-12-29)
- **MVP app is built** on Next.js 16.5.3 (App Router, React 19.3.1, TypeScript, Tailwind CSS v4, zod): storefront, auth, cart, checkout, buyer orders + reviews, seller workspace, admin workspace. Source in `src/`.
- **Phase 1 demo runtime = local SQLite** via built-in `node:sqlite` at `.data/gramkala.db` (auto-created + seeded on first run, gitignored). No env vars are needed locally; demo accounts use password `demo1234` (one-click login on `/login`). Requires Node.js 24+.
- **Phase 2 Supabase artifacts are ready** but not wired into the app yet:
  - `supabase/migrations/20261229000000_init.sql` — tables, triggers, RLS, RPCs (`place_order`, `update_sub_order_status`, `submit_review`), storage bucket `gramkala-images`. Validated on PGlite with 120 assertions.
  - `scripts/seed-supabase.mjs` — seeds Auth users + demo data via REST (no deps; reads `.env.local`).
  - `supabase/tests/migration.test.mjs` — `npm run test:db` replays the migration on PGlite and tests RLS/RPCs for every role (120 assertions, no Docker/credentials needed).
  - `supabase/README.md` — setup steps, security model, RPC signatures, cutover checklist.
- Cutover to Supabase Auth/PostgREST/Storage + Vercel deploy are **pending a Supabase project URL/keys** in `.env.local` (see `.env.example`).
- No Supabase CLI, Docker, Vercel CLI or `gh` CLI installed locally. Git remote: `origin https://github.com/dhruvvaka/gramkala.git` (branch `main`).

## Commands
- `npm install` — install dependencies.
- `npm run dev` — start dev server at http://localhost:3000 (SQLite demo; delete `.data/` while stopped to re-seed).
- `npm run typecheck` — `tsc --noEmit`.
- `npm run lint` — `eslint .`.
- `npm run build` — production build.
- `npm run test:db` — migration + RLS + RPC tests on PGlite (no Supabase project needed).
- `node scripts/seed-supabase.mjs [--reset]` — seed a hosted Supabase project (needs `.env.local`).
- Apply SQL migrations by pasting into Supabase SQL Editor (or `npx supabase db push` once the CLI is set up); never change schema only in the dashboard.

## Project
- 8-week college PBL: multi-vendor marketplace where rural women artisans sell handicrafts/art directly to buyers. Working name **GramKala** (placeholder).
- Roles: **buyer**, **artisan/seller**, **admin**. Deliverable is a full marketplace demo, not a production payment system.

## Agreed stack (confirm before changing)
- Next.js App Router + TypeScript + Tailwind CSS; Server Actions / Route Handlers.
- Supabase for Postgres, Auth (`@supabase/ssr`), and Storage.
- Commit SQL migrations under `supabase/migrations`; do not make schema changes only in the Supabase dashboard.
- Deploy target: Vercel + Supabase.
- Demo auth is email/password (phone OTP is future scope; Supabase phone auth needs a paid SMS provider).
- Payments: COD + clearly labelled demo UPI. Razorpay test mode is a stretch goal; never present demo payment as real.

## Non-negotiable domain rules
- Multi-artisan cart → **one `orders` row + one `sub_orders` row per seller**. Sellers must only see their own sub-orders, items, and earnings.
- Place orders through **one Postgres RPC**: validate product status/stock and recompute all totals server-side, then create order/sub-orders/items, decrement stock, and clear cart atomically. Never trust client-sent prices or totals.
- Snapshot commission and shipping into `sub_orders` at order time; changing rates must not rewrite old orders.
- Enforce role access with **Postgres RLS**, with admin checks via a helper function. Test policies using accounts of each role.
- Reviews are allowed only for delivered order items (one review per item).
- Storefront shows only `approved` products from `approved` sellers.

## MVP boundaries
- In scope: auth/roles, artisan application + admin verification, product CRUD with image upload, catalog/search/filters, artisan profiles, cart, checkout, buyer order history, seller order pipeline and earnings, admin orders/commission/stats, reviews.
- Defaults unless changed: flat ₹49 shipping per seller (free over ₹999), 10% commission, categories Handloom & Textiles / Pottery & Clay / Jewelry / Paintings & Art / Home Decor / Natural Products.
- Out of scope without asking: real payouts/settlements, shipping-carrier integration, chat, native app, recommendations.
- Stretch only: Hindi UI toggle (UI strings, not seller content), PWA, Razorpay test mode, wishlist.

## UI reviews
- Use the installed `web-design-guidelines` skill for UI/accessibility/UX audits; its rules are bundled under `.agents/skills/web-design-guidelines/references/`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
