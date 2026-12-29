# GramKala — Supabase setup (Phase 2)

This folder is the **database, security and seed layer** for the deployed app.
The local Phase 1 demo still runs on SQLite (`.data/gramkala.db`, no env vars needed);
the Next.js app is switched over to Supabase in the cutover step (see status at the bottom).

| File | Purpose |
| --- | --- |
| `migrations/20261229000000_init.sql` | Tables, indexes, triggers, helper functions, RLS policies, RPCs, storage bucket |
| `../scripts/seed-supabase.mjs` | Seeds Supabase Auth + demo marketplace data (mirrors the SQLite demo seed) |

---

## 1. Create the project (one time)

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**.
   Pick the free plan; **Mumbai (`ap-south-1`)** is closest to most users in India.
   Save the database password somewhere safe (only needed for direct Postgres access).
2. Open **SQL Editor → New query**, paste the entire contents of
   `supabase/migrations/20261229000000_init.sql`, and click **Run**.
   It should finish without errors.
   - CLI alternative (optional; needs the Supabase CLI): `npx supabase link --project-ref <ref>` then `npx supabase db push`.
3. In **Authentication → Providers → Email**, keep Email enabled.
   For the demo, turn **Confirm email** off (or leave it on — the seed script creates
   users with `email_confirm: true`).
4. Copy **Project URL**, **anon (publishable) key** and **service_role (secret) key** from
   **Project Settings → API** into `.env.local` (copy `.env.example`):

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...
   ```

   `.env*.local` is gitignored. The service-role key is only for local scripts — never
   put it in client code or in any `NEXT_PUBLIC_*` variable.

## 2. Seed demo data (one time, or after `--reset`)

Requires Node.js 24+ (no extra npm install needed — the script uses `fetch`).

```bash
node scripts/seed-supabase.mjs            # seeds an empty project
node scripts/seed-supabase.mjs --reset    # wipes marketplace tables, then re-seeds
```

It reads `.env.local` automatically and creates:

- **10 demo accounts** (password `demo1234`):
  `admin@gramkala.test`, `buyer@gramkala.test`, `rohan@gramkala.test`,
  `lakshmi@gramkala.test`, `meera@gramkala.test`, `sunita@gramkala.test`,
  `rukmini@gramkala.test`, `kamala@gramkala.test`, `ganga@gramkala.test`,
  `priya@gramkala.test` (pending artisan).
- 7 artisan shops (6 approved, 1 pending), 6 categories, 19 products (18 live, 1 pending),
  2 buyer addresses, 3 orders (`GK-<year>-1001…1003`), 7 sub-orders, 4 reviews and settings.

The seed script uses the Auth **Admin API** to create users (so the profile trigger fires),
then writes profiles, sellers, products, orders, items and reviews with the service-role key.
`--reset` deletes marketplace rows in dependency order; auth users/profiles are reused.

## 3. What the migration creates

### Tables (all in `public`, money in integer paise, timestamps `timestamptz`)

`profiles` (1:1 with `auth.users`), `sellers`, `categories`, `products`, `cart_items`,
`addresses`, `orders`, `sub_orders`, `order_items`, `reviews`, `settings`.

Key constraints:

- `sub_orders` has `unique (order_id, seller_id)` — one sub-order per seller per order.
- `order_items.line_total_paise = unit_price_paise * quantity` (checked).
- `sub_orders.seller_earning_paise = subtotal_paise - commission_paise` (checked).
- `reviews.order_item_id` is `UNIQUE` — one review per purchased item.
- `orders.total_paise = subtotal_paise + shipping_total_paise` (checked).
- `reviews.rating` 1–5; product stock ≥ 0; MRP ≥ price; slugs unique.

### Roles and auth

- `profiles.role` is `buyer`, `seller` or `admin`; a user's own email/id/role cannot be
  changed by the user (trigger `profiles_before_update`).
- On `auth.users` insert, `handle_new_user()` creates a profile from user metadata.
  Metadata may only choose `buyer` or `seller`; an admin must be promoted explicitly
  (the seed script does this with the service-role key).
- `public.public_profiles` is a definer view exposing only `id`, `name`, `role`
  (never email) so reviews and order pages can show names.

### Row Level Security (RLS enabled on every table)

| Table | Buyer | Seller | Admin | Public / anon |
| --- | --- | --- | --- | --- |
| `profiles` | read/update own | read/update own + read buyers who ordered from them | read/update all | via `public_profiles` (id, name, role) only |
| `sellers` | read approved + shops they ordered from | read own; update own shop (verification fields locked) | read/update all | read approved only |
| `categories` | read | read | full CRUD | read |
| `products` | read approved products of approved sellers | read own; insert pending (only if approved seller); update own under trigger rules; archive own | full read/insert/update | read approved products of approved sellers only |
| `cart_items` | full CRUD on own rows; new rows must be an approved product of an approved seller with enough stock | — | — | — |
| `addresses` | full CRUD on own rows | — | read all | — |
| `orders`, `sub_orders`, `order_items` | read own orders → their sub-orders/items | read orders containing their sub-order, only their own sub-orders/items | read all | — |
| `reviews` | read public; insert only for own **delivered** order item (once) | read public | read | read |
| `settings` | read | read | full CRUD | read |

Write access to `orders` / `sub_orders` / `order_items` is intentionally **not granted**:
they are written only by the `security definer` RPCs below. `products` status changes are
guarded by the `products_before_write` trigger (sellers cannot approve/reject products,
editing an archived product is blocked, a product can only be approved when its seller
is approved).

`is_admin()` (and the other helpers in the migration) are `security definer` functions
so RLS checks never recurse and always read the true role.

### RPCs (call with `supabase.rpc(...)`)

| RPC | Who | What it does |
| --- | --- | --- |
| `place_order(p_address_id bigint, p_payment_method text)` → `(order_id, order_number, payment_method)` | authenticated buyer | The **only** way to create an order. Locks the cart's product rows, validates address/payment method/status/stock, recomputes subtotal, per-seller shipping (₹49 flat, free at ₹999+) and 10% commission (rounded) from DB prices and settings, snapshots them on `sub_orders`, inserts order + one sub-order per seller + item snapshots, decrements stock, clears the cart — all atomically. Serialises checkouts per buyer and order-number generation with advisory locks. |
| `update_sub_order_status(p_sub_order_id bigint, p_action text)` → `(sub_order_id, status, message)` | approved seller, own sub-orders | `advance` walks `pending → accepted → packed → shipped → delivered`; `cancel` is allowed only from `pending`/`accepted`/`packed` and restores stock. Delivering the last open COD sub-order marks the order paid. |
| `submit_review(p_order_item_id bigint, p_rating integer, p_body text)` → `(review_id, message)` | buyer, own delivered item | Validates rating/body, checks ownership + delivered status + one-per-item with friendly errors (the RLS insert policy enforces the same rules as defence in depth). |

Typical calls:

```ts
const { data, error } = await supabase.rpc("place_order", {
  p_address_id: addressId,
  p_payment_method: "demo_upi", // "cod" | "demo_upi"
});
// data: [{ order_id, order_number, payment_method }]

await supabase.rpc("update_sub_order_status", {
  p_sub_order_id: subOrderId,
  p_action: "advance", // or "cancel"
});

await supabase.rpc("submit_review", {
  p_order_item_id: itemId,
  p_rating: 5,
  p_body: "Lovely weave…",
});
```

### Storage

- Bucket **`gramkala-images`** (public read, 5 MB limit, JPEG/PNG/WebP).
- Upload paths must start with the user's id: `<auth-user-id>/<filename>`.
- Only the owner can insert/update/delete objects under their folder; anyone can read.
- Public URL shape: `<NEXT_PUBLIC_SUPABASE_URL>/storage/v1/object/public/gramkala-images/<path>`.

### Settings

`settings` rows seeded in the migration and by the seed script:

| key | default | meaning |
| --- | --- | --- |
| `commission_rate` | `0.1` | 10% of each sub-order's item subtotal, rounded to nearest paise |
| `flat_shipping_paise` | `4900` | ₹49 flat shipping per seller |
| `free_shipping_threshold_paise` | `99900` | free shipping once that seller's subtotal reaches ₹999 |

`place_order` reads these at order time and **snapshots** the results into `sub_orders`,
so changing a rate never rewrites old orders.

## 4. Automated tests

```bash
npm run test:db
```

This runs `supabase/tests/migration.test.mjs`: the real migration is executed on a Postgres
engine compiled to WASM (PGlite 0.6.4, a devDependency) with small Supabase-like
`auth`/`storage` stubs, then every role's policies and the RPCs are exercised. **120
assertions**, covering:

- anonymous storefront sees only approved products from approved sellers;
- profile trigger creates profiles, metadata cannot self-assign `admin`;
- buyers cannot insert orders/products directly or see each other's data;
- `place_order` totals (subtotal, per-seller shipping, 10% commission, earnings), stock
  decrement, cart clear, address snapshot, COD vs Demo UPI payment status;
- `place_order` rejects empty carts, wrong addresses, invalid payment methods, archived
  products, and quantities above current stock (leaving cart and stock untouched);
- sellers only see their own sub-orders/items, can advance/cancel via RPC only, cannot
  approve their own products or self-verify; cancelling restores stock; COD order becomes
  paid only when every sub-order is delivered/cancelled;
- reviews blocked before delivery, allowed once after delivery, duplicate rejected,
  other buyers' items rejected, public reads work via `public_profiles`;
- admin can verify sellers, approve products (only for approved sellers), manage
  categories/settings; admin sees all orders/profiles;
- storage policies allow own-folder uploads and block other folders / anon writes.

The seed script was exercised against a mock of the Supabase Auth Admin + PostgREST APIs
(fresh seed and `--reset` both produce 10 accounts, 7 artisans, 6 categories, 19 products,
3 orders, 7 sub-orders, 4 reviews).

**Not yet tested against a hosted Supabase project** — that requires the project URL/keys.
No Docker, Supabase CLI or hosted Postgres is needed for `npm run test:db`.

## 5. Cutover status

| Piece | Status |
| --- | --- |
| Schema, triggers, RLS, RPCs, storage bucket migration | Done (validated on PGlite) |
| Demo seed script + docs | Done (flow validated on mock; needs one real run) |
| Next.js app cutover (Supabase Auth + `@supabase/ssr`, async data layer via PostgREST/RPCs, Storage uploads, remove `node:sqlite`) | **Pending — needs `.env.local` with the project URL/keys** |
| Vercel deploy | Pending (after app cutover) |

Once `.env.local` is filled in, the cutover should:

1. Add `@supabase/supabase-js` + `@supabase/ssr`; server/browser clients + Next 16 `proxy.ts`
   to refresh sessions and guard `/admin`, `/seller`, `/account` routes.
2. Replace `src/lib/auth.ts` sessions with Supabase Auth (`signInWithPassword`, `signUp`
   with `options.data: { name, role }`, `signOut`) and read role from `profiles`.
3. Replace the SQLite queries in `src/lib/{catalog,cart,orders,seller,admin}.ts` with
   PostgREST selects/RPCs (`place_order`, `update_sub_order_status`, `submit_review`).
4. Send product/shop images to Storage (`gramkala-images/<uid>/…`) instead of base64.
5. Re-run the live flow on the deployed URL: demo login → cart → checkout → seller
   pipeline → review → admin approvals; add the Vercel URL to Supabase Auth's redirect URLs.
