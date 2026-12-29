/**
 * Migration + RLS + RPC tests for GramKala's Supabase schema.
 *
 * Runs the real migration on PGlite (Postgres compiled to WASM) with small stubs for
 * Supabase's `auth` and `storage` schemas, then exercises the policies as anon, buyer,
 * seller and admin users. No Supabase project, Docker or credentials needed.
 *
 *   npm run test:db
 */
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const MIGRATION = readFileSync(
  new URL("../migrations/20261229000000_init.sql", import.meta.url),
  "utf8",
);

const db = new PGlite();
let failures = 0;
let passes = 0;

function check(name, cond, extra = "") {
  if (cond) {
    passes += 1;
    console.log(`ok   ${name}`);
  } else {
    failures += 1;
    console.log(`FAIL ${name}${extra ? ` :: ${extra}` : ""}`);
  }
}

async function expectError(name, fn, pattern) {
  try {
    await fn();
    check(name, false, "expected an error but the query succeeded");
  } catch (error) {
    const msg = error?.message ?? String(error);
    check(name, pattern ? new RegExp(pattern, "i").test(msg) : true, msg);
  }
}

/* ------------------------------------------------------------------ */
/* Supabase stubs (auth + storage) so the migration can run on PGlite */
/* ------------------------------------------------------------------ */
await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;

  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text unique,
    raw_user_meta_data jsonb not null default '{}'::jsonb,
    created_at timestamptz not null default now()
  );
  create function auth.uid() returns uuid language sql stable as $$
    select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
  $$;
  create function auth.role() returns text language sql stable as $$
    select coalesce(
      nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
      current_user
    )
  $$;
  grant usage on schema auth to anon, authenticated, service_role;
  grant execute on function auth.uid(), auth.role() to anon, authenticated, service_role;

  create schema storage;
  create table storage.buckets (
    id text primary key,
    name text not null,
    public boolean not null default false,
    file_size_limit bigint,
    allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text not null references storage.buckets(id),
    name text not null,
    owner uuid,
    created_at timestamptz not null default now()
  );
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql immutable as $$
    select (string_to_array(name, '/'))[1:greatest(array_length(string_to_array(name, '/'), 1) - 1, 0)]
  $$;
  grant usage on schema storage to anon, authenticated, service_role;
  grant select on storage.buckets to anon, authenticated, service_role;
  grant select, insert, update, delete on storage.objects to anon, authenticated, service_role;
`);

await db.exec(MIGRATION);
console.log("migration applied");

/* ------------------------------------------------------------------ */
/* Session helpers                                                     */
/* ------------------------------------------------------------------ */
async function claim(sub, role) {
  const claims = sub ? JSON.stringify({ sub, role }) : "";
  await db.query("select set_config('request.jwt.claims', $1, false)", [claims]);
}

async function asRole(role, sub, fn) {
  await db.exec(`set role ${role}`);
  await claim(sub, role);
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
    await claim(null, null);
  }
}

const asAnon = (fn) => asRole("anon", null, fn);
const asUser = (sub, fn) => asRole("authenticated", sub, fn);

const U = {
  admin: "00000000-0000-0000-0000-000000000001",
  kavya: "00000000-0000-0000-0000-000000000002",
  rohan: "00000000-0000-0000-0000-000000000003",
  lakshmi: "00000000-0000-0000-0000-000000000004",
  meera: "00000000-0000-0000-0000-000000000005",
  priya: "00000000-0000-0000-0000-000000000006",
  kiran: "00000000-0000-0000-0000-000000000007",
};

async function q(sql, params = []) {
  return (await db.query(sql, params)).rows;
}
const one = async (sql, params = []) => (await q(sql, params))[0];

/* ------------------------------------------------------------------ */
/* 1. Auth trigger + profiles                                          */
/* ------------------------------------------------------------------ */
await q(
  `insert into auth.users (id, email, raw_user_meta_data) values
     ($1, 'admin@gramkala.test', '{"name":"Ananya Rao","role":"admin"}'),
     ($2, 'buyer@gramkala.test', '{"name":"Kavya Sharma","role":"buyer"}'),
     ($3, 'rohan@gramkala.test', '{"name":"Rohan Mehta","role":"buyer"}'),
     ($4, 'lakshmi@gramkala.test', '{"name":"Lakshmi Mahapatra","role":"seller"}'),
     ($5, 'meera@gramkala.test', '{"name":"Meera Devi","role":"seller"}'),
     ($6, 'priya@gramkala.test', '{"name":"Priya Rawat","role":"seller"}'),
     ($7, 'kiran@gramkala.test', '{"name":"Kiran Test","role":"seller"}')`,
  [U.admin, U.kavya, U.rohan, U.lakshmi, U.meera, U.priya, U.kiran],
);

const adminProfile = await one("select * from public.profiles where id = $1", [U.admin]);
check("trigger creates profile", adminProfile?.name === "Ananya Rao");
check("metadata cannot self-assign admin", adminProfile?.role === "buyer");
check(
  "trigger assigns seller role from metadata",
  (await one("select role from public.profiles where id = $1", [U.lakshmi]))?.role === "seller",
);

// Seed script (service role) promotes the demo admin.
await q("update public.profiles set role = 'admin' where id = $1", [U.admin]);
check(
  "service role can promote admin",
  (await one("select role from public.profiles where id = $1", [U.admin]))?.role === "admin",
);

await q(
  `insert into auth.users (id, email, raw_user_meta_data)
   values (gen_random_uuid(), 'a@b.co', '{"name":"A","role":"admin"}')`,
);
check(
  "short name falls back safely",
  (await one("select name, role from public.profiles where email = 'a@b.co'"))?.name === "User",
);

/* ------------------------------------------------------------------ */
/* 2. Seed domain data as superuser                                    */
/* ------------------------------------------------------------------ */
const [catTextiles] = (
  await q(
    `insert into public.categories (name, slug, emoji, description, sort_order)
     values ('Handloom & Textiles', 'handloom-textiles', '🧵', 'Sarees and stoles.', 1) returning id`,
  )
).map((r) => r.id);
const [catPottery] = (
  await q(
    `insert into public.categories (name, slug, emoji, description, sort_order)
     values ('Pottery & Clay', 'pottery-clay', '🏺', 'Terracotta pieces.', 2) returning id`,
  )
).map((r) => r.id);

async function addSeller(userId, shop, slug, status) {
  const row = await one(
    `insert into public.sellers (user_id, shop_name, slug, craft_type, state, story, verification_status, verified_at)
     values ($1, $2, $3, 'Handloom', 'Odisha', 'A story long enough to pass the minimum length check for sellers.', $4,
             case when $4 = 'approved' then now() else null end)
     returning id`,
    [userId, shop, slug, status],
  );
  return row.id;
}
const lakshmiSeller = await addSeller(U.lakshmi, "Lakshmi Handloom", "lakshmi-handloom", "approved");
const meeraSeller = await addSeller(U.meera, "Meera's Clay Studio", "meeras-clay-studio", "approved");
const priyaSeller = await addSeller(U.priya, "Priya's Pantry", "priyas-pantry", "pending");
const kiranSeller = await addSeller(U.kiran, "Kiran Crafts", "kiran-crafts", "approved");

async function addProduct(sellerId, categoryId, title, slug, price, stock, status) {
  const row = await one(
    `insert into public.products (seller_id, category_id, title, slug, description, price_paise, stock, image_url, status)
     values ($1, $2, $3, $4, 'A handcrafted product description with plenty of detail for buyers.', $5, $6, '/images/products/p-test.jpg', $7)
     returning id`,
    [sellerId, categoryId, title, slug, price, stock, status],
  );
  return row.id;
}
const pSaree = await addProduct(lakshmiSeller, catTextiles, "Sambalpuri Saree", "sambalpuri-saree", 100000, 6, "approved");
const pBowl = await addProduct(meeraSeller, catPottery, "Terracotta Bowl", "terracotta-bowl", 49900, 5, "approved");
const pRunner = await addProduct(lakshmiSeller, catTextiles, "Table Runner", "table-runner", 74900, 10, "pending");
const pCup = await addProduct(meeraSeller, catPottery, "Clay Cup", "clay-cup", 20000, 3, "approved");
const pKiran = await addProduct(kiranSeller, catPottery, "Kiran Pot", "kiran-pot", 30000, 4, "approved");
await addProduct(lakshmiSeller, catTextiles, "Old Stole", "old-stole", 40000, 2, "archived");

check("service role settings seeded", (await one("select count(*)::int as n from public.settings"))?.n === 3);

/* ------------------------------------------------------------------ */
/* 3. Public catalog visibility                                        */
/* ------------------------------------------------------------------ */
await asAnon(async () => {
  const products = await q("select slug from public.products order by slug");
  check(
    "anon sees only approved products from approved sellers",
    products.map((p) => p.slug).join(",") === "clay-cup,kiran-pot,sambalpuri-saree,terracotta-bowl",
    JSON.stringify(products),
  );
  const sellers = await q("select slug from public.sellers order by slug");
  check(
    "anon sees only approved sellers",
    sellers.map((s) => s.slug).join(",") === "kiran-crafts,lakshmi-handloom,meeras-clay-studio",
  );
  const cats = await q("select count(*)::int as n from public.categories");
  check("anon sees categories", cats[0].n === 2);
  const names = await q("select count(*)::int as n from public.public_profiles");
  check("anon reads public_profiles", names[0].n >= 7);
  const profiles = await asAnon(() => q("select * from public.profiles"));
  check("anon cannot read profiles table", profiles.length === 0);
  const orders = await q("select * from public.orders");
  check("anon cannot read orders", orders.length === 0);
});

/* ------------------------------------------------------------------ */
/* 4. Buyer cart + address rules                                      */
/* ------------------------------------------------------------------ */
await expectError(
  "anon cannot insert cart items",
  () => asAnon(() => q("insert into public.cart_items (user_id, product_id, quantity) values ($1,$2,1)", [U.kavya, pSaree])),
  "row-level security|permission denied",
);

const kavyaAddressId = await asUser(U.kavya, async () => {
  await q("insert into public.cart_items (user_id, product_id, quantity) values ($1,$2,1)", [U.kavya, pSaree]);
  await q("insert into public.cart_items (user_id, product_id, quantity) values ($1,$2,2)", [U.kavya, pBowl]);
  const rows = await q("select product_id, quantity from public.cart_items where user_id = $1 order by product_id", [U.kavya]);
  check("buyer adds approved products to cart", rows.length === 2, JSON.stringify(rows));

  const addr = await q(
    `insert into public.addresses (user_id, label, full_name, phone, line1, city, state, pincode, is_default)
     values ($1, 'Home', 'Kavya Sharma', '9876543210', 'Flat 302, Lotus Residency', 'Pune', 'Maharashtra', '411045', true)
     returning id`,
    [U.kavya],
  );
  const addr2 = await q(
    `insert into public.addresses (user_id, label, full_name, phone, line1, city, state, pincode, is_default)
     values ($1, 'Office', 'Kavya Sharma', '9876543210', '1 Business Park', 'Pune', 'Maharashtra', '411001', true)
     returning id`,
    [U.kavya],
  );
  const defaults = await q("select id from public.addresses where user_id = $1 and is_default", [U.kavya]);
  check("only one default address kept", defaults.length === 1 && defaults[0].id === Number(addr2[0].id));
  check("first address created", Number(addr[0].id) > 0);
  return Number(addr2[0].id);
});

await expectError(
  "buyer cannot add pending product to cart",
  () => asUser(U.kavya, () => q("insert into public.cart_items (user_id, product_id, quantity) values ($1,$2,1)", [U.kavya, pRunner])),
  "row-level security",
);
await expectError(
  "buyer cannot add more than stock",
  () => asUser(U.kavya, () => q("insert into public.cart_items (user_id, product_id, quantity) values ($1,$2,99)", [U.kavya, pCup])),
  "row-level security",
);
await expectError(
  "buyer cannot insert a product directly",
  () => asUser(U.kavya, () => q(
    `insert into public.products (seller_id, category_id, title, slug, description, price_paise, stock, image_url)
     values ($1,$2,'Fake','fake','A fake product with a long enough description.',1000,1,'/x.jpg')`,
    [lakshmiSeller, catTextiles],
  )),
  "row-level security",
);

await asUser(U.rohan, async () => {
  const carts = await q("select * from public.cart_items where user_id = $1", [U.kavya]);
  check("other buyers cannot see Kavya's cart", carts.length === 0);
  const addrs = await q("select * from public.addresses where user_id = $1", [U.kavya]);
  check("other buyers cannot see Kavya's addresses", addrs.length === 0);
  await expectError(
    "buyer cannot create an order directly",
    () => q(
      `insert into public.orders (order_number, buyer_id, subtotal_paise, shipping_total_paise, total_paise, payment_method, payment_status, address_json)
       values ('HACK-1', $1, 0, 0, 0, 'cod', 'pending', '{}'::jsonb)`,
      [U.rohan],
    ),
    "row-level security",
  );
});

/* ------------------------------------------------------------------ */
/* 5. place_order() — atomic, server-side totals                      */
/* ------------------------------------------------------------------ */
await expectError(
  "place_order rejects someone else's address",
  () => asUser(U.rohan, () => q("select * from public.place_order($1, 'cod')", [kavyaAddressId])),
  "valid delivery address",
);
await expectError(
  "place_order rejects an empty cart",
  () => asUser(U.rohan, () => q("select * from public.place_order($1, 'cod')", [kavyaAddressId])),
  "valid delivery address|cart is empty",
);
await expectError(
  "place_order rejects invalid payment method",
  () => asUser(U.kavya, () => q("select * from public.place_order($1, 'card')", [kavyaAddressId])),
  "valid payment method",
);

const placed = await asUser(U.kavya, async () => {
  const res = await q("select * from public.place_order($1, 'demo_upi')", [kavyaAddressId]);
  return res[0];
});
check("place_order returns order", Boolean(placed?.order_id) && /^GK-\d{4}-\d+$/.test(placed?.order_number ?? ""), JSON.stringify(placed));
check("place_order echoes payment method", placed?.payment_method === "demo_upi");

const order1 = await one("select * from public.orders where id = $1", [placed.order_id]);
check("order subtotal = 100000 + 2*49900", order1?.subtotal_paise === 199800, JSON.stringify(order1));
check("shipping = free for saree + 4900 for bowl seller", order1?.shipping_total_paise === 4900);
check("total = subtotal + shipping", order1?.total_paise === 204700);
check("demo_upi marks payment paid", order1?.payment_status === "paid");
check(
  "address snapshot uses camelCase keys",
  order1?.address_json?.fullName === "Kavya Sharma" && order1?.address_json?.pincode === "411001",
  `${typeof order1?.address_json} :: ${JSON.stringify(order1?.address_json)}`,
);

const subs1 = await q("select * from public.sub_orders where order_id = $1 order by seller_id", [placed.order_id]);
check("one sub-order per seller", subs1.length === 2, JSON.stringify(subs1));
const subLakshmi = subs1.find((s) => s.seller_id === lakshmiSeller);
const subMeera = subs1.find((s) => s.seller_id === meeraSeller);
check("saree seller subtotal 100000, free shipping, 10% commission 10000, earning 90000",
  subLakshmi?.subtotal_paise === 100000 && subLakshmi?.shipping_fee_paise === 0 &&
  subLakshmi?.commission_paise === 10000 && subLakshmi?.seller_earning_paise === 90000,
  JSON.stringify(subLakshmi));
check("bowl seller subtotal 99800, shipping 4900, commission 9980, earning 89820",
  subMeera?.subtotal_paise === 99800 && subMeera?.shipping_fee_paise === 4900 &&
  subMeera?.commission_paise === 9980 && subMeera?.seller_earning_paise === 89820,
  JSON.stringify(subMeera));

const items1 = await q("select * from public.order_items where sub_order_id in (select id from public.sub_orders where order_id = $1) order by id", [placed.order_id]);
const lakshmiItem = items1.find((i) => i.sub_order_id === subLakshmi.id);
const meeraItem = items1.find((i) => i.sub_order_id === subMeera.id);
check("two order items snapshotted", items1.length === 2 && items1.every((i) => i.title_snapshot && i.image_snapshot));
check("saree stock decremented 6 -> 5", (await one("select stock from public.products where id = $1", [pSaree]))?.stock === 5);
check("bowl stock decremented 5 -> 3", (await one("select stock from public.products where id = $1", [pBowl]))?.stock === 3);
check("cart cleared after checkout", (await one("select count(*)::int as n from public.cart_items where user_id = $1", [U.kavya]))?.n === 0);

// Empty cart second attempt
await expectError(
  "second place_order with empty cart fails",
  () => asUser(U.kavya, () => q("select * from public.place_order($1, 'cod')", [kavyaAddressId])),
  "cart is empty",
);

/* ------------------------------------------------------------------ */
/* 6. Buyer/seller isolation                                          */
/* ------------------------------------------------------------------ */
await asUser(U.rohan, async () => {
  check("other buyer can't read order", (await q("select * from public.orders where id = $1", [placed.order_id])).length === 0);
  check("other buyer can't read sub-orders", (await q("select * from public.sub_orders where order_id = $1", [placed.order_id])).length === 0);
  check("other buyer can't read order items", (await q("select * from public.order_items where sub_order_id = $1", [subLakshmi.id])).length === 0);
  check("other buyer can't read seller's buyer profile", (await q("select * from public.profiles where id = $1", [U.kavya])).length === 0);
});

await asUser(U.lakshmi, async () => {
  const subs = await q("select id, seller_id from public.sub_orders where order_id = $1", [placed.order_id]);
  check("seller sees only their own sub-order", subs.length === 1 && subs[0].seller_id === lakshmiSeller, JSON.stringify(subs));
  const orders = await q("select id from public.orders where id = $1", [placed.order_id]);
  check("seller sees the parent order for their sub-order", orders.length === 1);
  const items = await q("select id from public.order_items where sub_order_id in (select id from public.sub_orders where order_id = $1)", [placed.order_id]);
  check("seller sees only their own order items", items.length === 1 && items[0].id === items1.find((i) => i.sub_order_id === subLakshmi.id).id);
  const buyers = await q("select id, name from public.profiles where id = $1", [U.kavya]);
  check("seller sees buyer profile for their order", buyers.length === 1 && buyers[0].name === "Kavya Sharma");
  check("seller doesn't see unrelated buyer profile", (await q("select id from public.profiles where id = $1", [U.rohan])).length === 0);
  await expectError(
    "seller cannot update another seller's sub-order",
    () => q("select * from public.update_sub_order_status($1, 'advance')", [subMeera.id]),
    "could not be found",
  );
  const direct = await q("update public.sub_orders set status = 'delivered' where id = $1 returning id", [subLakshmi.id]);
  check("seller can't directly update sub_orders", direct.length === 0);
  await expectError(
    "seller can't insert order items directly",
    () => q(
      `insert into public.order_items (sub_order_id, product_id, title_snapshot, image_snapshot, unit_price_paise, quantity, line_total_paise)
       values ($1, $2, 'x', 'y', 1, 1, 1)`,
      [subLakshmi.id, pSaree],
    ),
    "row-level security",
  );
});

/* ------------------------------------------------------------------ */
/* 7. Seller product + shop rules                                     */
/* ------------------------------------------------------------------ */
await asUser(U.lakshmi, async () => {
  const newProd = await q(
    `insert into public.products (seller_id, category_id, title, slug, description, price_paise, stock, image_url, status)
     values ($1,$2,'New Stole','new-stole','A brand new handwoven stole description for testing.',49900,4,'/x.jpg','approved')
     returning id, status`,
    [lakshmiSeller, catTextiles],
  );
  check("seller insert is forced to pending even if approved requested", newProd[0]?.status === "pending", JSON.stringify(newProd));

  await expectError(
    "seller cannot approve their own product",
    () => q("update public.products set status = 'approved' where id = $1", [newProd[0].id]),
    "only an admin|row-level security",
  );
  await expectError(
    "seller cannot reject their own product",
    () => q("update public.products set status = 'rejected' where id = $1", [newProd[0].id]),
    "only an admin",
  );

  const edited = await q(
    "update public.products set title = 'Edited Stole', price_paise = 54900 where id = $1 returning title, price_paise, status",
    [pSaree],
  );
  check(
    "seller can edit an approved product",
    edited[0]?.title === "Edited Stole" && edited[0]?.price_paise === 54900,
    JSON.stringify(edited),
 );

  const archived = await q("update public.products set status = 'archived' where id = $1 returning status", [newProd[0].id]);
  check("seller can archive a product", archived[0]?.status === "archived");
  await expectError(
    "archived product cannot be edited",
    () => q("update public.products set title = 'Again' where id = $1", [newProd[0].id]),
    "archived products cannot be edited",
  );

  await expectError(
    "seller cannot edit another seller's product",
    () => q("update public.products set price_paise = 100 where id = $1 returning id", [pBowl]).then((r) => {
      if (r.length === 0) throw new Error("no rows updated");
    }),
    "no rows updated",
  );
  const otherSeller = await q("update public.sellers set shop_name = 'Hijacked' where id = $1 returning id", [priyaSeller]);
  check("seller cannot edit another seller's shop", otherSeller.length === 0);
  await q("update public.sellers set shop_name = 'Lakshmi Handloom Co' where id = $1", [lakshmiSeller]);
  check("seller can edit own shop name", (await one("select shop_name from public.sellers where id = $1", [lakshmiSeller]))?.shop_name === "Lakshmi Handloom Co");
  const slugTry = await q("update public.sellers set slug = 'changed' where id = $1 returning slug", [lakshmiSeller]);
  check("seller slug is immutable", slugTry[0]?.slug === "lakshmi-handloom");
});

await asUser(U.priya, async () => {
  check("pending seller cannot see another seller's pending product", (await q("select id from public.products where id = $1", [pRunner])).length === 0);
  check("pending seller can browse the public catalog", (await q("select id from public.products where id = $1", [pBowl])).length === 1);
  await expectError(
    "pending seller cannot create products",
    () => q(
      `insert into public.products (seller_id, category_id, title, slug, description, price_paise, stock, image_url)
       values ($1,$2,'Pending Product','pending-product','A pending seller product with enough description.',1000,1,'/x.jpg')`,
      [priyaSeller, catTextiles],
    ),
    "row-level security",
  );
  const up = await q("update public.sellers set verification_status = 'approved' where id = $1 returning verification_status", [priyaSeller]);
  check("seller cannot self-approve verification (trigger preserves status)", up[0]?.verification_status === "pending", JSON.stringify(up));
});

await expectError(
  "buyer cannot create a seller row",
  () => asUser(U.kavya, () => q(
    `insert into public.sellers (user_id, shop_name, slug, craft_type, state, story)
     values ($1, 'Kavya Shop', 'kavya-shop', 'Crafts', 'Maharashtra', 'A long enough story for the shop application to pass checks.')`,
    [U.kavya],
  )),
  "row-level security",
);

/* ------------------------------------------------------------------ */
/* 8. Fulfilment RPC + reviews                                        */
/* ------------------------------------------------------------------ */
await expectError(
  "buyer cannot call update_sub_order_status",
  () => asUser(U.kavya, () => q("select * from public.update_sub_order_status($1, 'advance')", [subLakshmi.id])),
  "only the artisan",
);

await asUser(U.kavya, async () => {
  await expectError(
    "review blocked before delivery",
    () => q("select * from public.submit_review($1, 5, 'Lovely weave, arrived quickly.')", [lakshmiItem.id]),
    "once it has been delivered",
  );
  await expectError(
    "direct review insert blocked before delivery",
    () => q("insert into public.reviews (order_item_id, product_id, buyer_id, rating, body) values ($1,$2,$3,5,'Great product overall.')", [lakshmiItem.id, pSaree, U.kavya]),
    "row-level security",
  );
});

let advanceRes;
await asUser(U.lakshmi, async () => {
  for (const expected of ["accepted", "packed", "shipped", "delivered"]) {
    advanceRes = await q("select * from public.update_sub_order_status($1, 'advance')", [subLakshmi.id]);
    check(`fulfilment advances to ${expected}`, advanceRes[0]?.status === expected, JSON.stringify(advanceRes));
  }
  check("delivered message mentions review", /review/i.test(advanceRes[0]?.message ?? ""));
  await expectError(
    "cannot advance a delivered sub-order",
    () => q("select * from public.update_sub_order_status($1, 'advance')", [subLakshmi.id]),
    "already delivered",
  );
  await expectError(
    "cannot cancel a delivered sub-order",
    () => q("select * from public.update_sub_order_status($1, 'cancel')", [subLakshmi.id]),
    "can't be cancelled",
  );
});

await asUser(U.kavya, async () => {
  await expectError(
    "rating must be 1..5",
    () => q("select * from public.submit_review($1, 6, 'Great product overall.')", [lakshmiItem.id]),
    "rating from 1 to 5",
  );
  await expectError(
    "review body needs 3+ characters",
    () => q("select * from public.submit_review($1, 5, 'ok')", [lakshmiItem.id]),
    "few words",
  );
  const review = await q("select * from public.submit_review($1, 5, 'The colours are even lovelier in person.')", [lakshmiItem.id]);
  check("review succeeds after delivery", Boolean(review[0]?.review_id), JSON.stringify(review));
  await expectError(
    "second review on same item rejected",
    () => q("select * from public.submit_review($1, 4, 'Trying to review twice here.')", [lakshmiItem.id]),
    "already reviewed",
  );
  await expectError(
    "direct duplicate review blocked by unique constraint",
    () => q("insert into public.reviews (order_item_id, product_id, buyer_id, rating, body) values ($1,$2,$3,4,'Another review attempt.')", [lakshmiItem.id, pSaree, U.kavya]),
    "duplicate key|unique",
  );
  await expectError(
    "cannot review another buyer's item",
    () => asUser(U.rohan, () => q("select * from public.submit_review($1, 5, 'Not my purchase at all.')", [meeraItem.id])),
    "couldn't find that purchase",
  );
});

await asAnon(async () => {
  const reviews = await q("select r.id, p.name as buyer_name from public.reviews r join public.public_profiles p on p.id = r.buyer_id");
  check("anon can read reviews with public buyer name", reviews.length === 1 && reviews[0].buyer_name === "Kavya Sharma", JSON.stringify(reviews));
});

/* ------------------------------------------------------------------ */
/* 9. COD order + multi-seller payment status + cancel restore stock  */
/* ------------------------------------------------------------------ */
const rohanAddressId = await asUser(U.rohan, async () => {
  const addr = await q(
    `insert into public.addresses (user_id, label, full_name, phone, line1, city, state, pincode, is_default)
     values ($1, 'Home', 'Rohan Mehta', '9812345678', '12, Rose Villa', 'Pune', 'Maharashtra', '411001', true)
     returning id`,
    [U.rohan],
  );
  return Number(addr[0].id);
});

const codPlaced = await asUser(U.rohan, async () => {
  await q("insert into public.cart_items (user_id, product_id, quantity) values ($1,$2,1)", [U.rohan, pSaree]);
  await q("insert into public.cart_items (user_id, product_id, quantity) values ($1,$2,1)", [U.rohan, pCup]);
  return (await q("select * from public.place_order($1, 'cod')", [rohanAddressId]))[0];
});
const codOrder = await one("select * from public.orders where id = $1", [codPlaced.order_id]);
check("COD order starts payment pending", codOrder?.payment_status === "pending");
check("COD order includes shipping for both sellers (2 x 4900)", codOrder?.shipping_total_paise === 9800, JSON.stringify(codOrder));
const codSubs = await q("select * from public.sub_orders where order_id = $1 order by seller_id", [codPlaced.order_id]);
const codLak = codSubs.find((s) => s.seller_id === lakshmiSeller);
const codMee = codSubs.find((s) => s.seller_id === meeraSeller);

await asUser(U.lakshmi, async () => {
  for (let i = 0; i < 4; i += 1) {
    await q("select * from public.update_sub_order_status($1, 'advance')", [codLak.id]);
  }
});
check(
  "COD order stays pending while another seller's sub-order is open",
  (await one("select payment_status from public.orders where id = $1", [codPlaced.order_id]))?.payment_status === "pending",
);
await asUser(U.meera, async () => {
  for (let i = 0; i < 4; i += 1) {
    await q("select * from public.update_sub_order_status($1, 'advance')", [codMee.id]);
  }
});
check(
  "COD order becomes paid once all sub-orders are delivered",
  (await one("select payment_status from public.orders where id = $1", [codPlaced.order_id]))?.payment_status === "paid",
);

// Cancel restore stock
const cupStockBefore = (await one("select stock from public.products where id = $1", [pCup]))?.stock;
const cancelPlaced = await asUser(U.rohan, async () => {
  await q("insert into public.cart_items (user_id, product_id, quantity) values ($1,$2,2)", [U.rohan, pCup]);
  return (await q("select * from public.place_order($1, 'cod')", [rohanAddressId]))[0];
});
check("stock decremented on new order", (await one("select stock from public.products where id = $1", [pCup]))?.stock === cupStockBefore - 2);
const cancelSub = await one("select * from public.sub_orders where order_id = $1", [cancelPlaced.order_id]);
await asUser(U.meera, async () => {
  const res = await q("select * from public.update_sub_order_status($1, 'cancel')", [cancelSub.id]);
  check("seller cancel succeeds", res[0]?.status === "cancelled", JSON.stringify(res));
});
check("cancel restores stock", (await one("select stock from public.products where id = $1", [pCup]))?.stock === cupStockBefore);
await asUser(U.meera, async () => {
  await expectError(
    "cancelled sub-order cannot advance",
    () => q("select * from public.update_sub_order_status($1, 'advance')", [cancelSub.id]),
    "already cancelled",
  );
});

/* ------------------------------------------------------------------ */
/* 10. Stock / availability re-validation inside place_order          */
/* ------------------------------------------------------------------ */
await asUser(U.rohan, async () => {
  await q("insert into public.cart_items (user_id, product_id, quantity) values ($1,$2,2)", [U.rohan, pCup]);
});
// Someone else buys most of the stock after Rohan added it to the cart.
await q("update public.products set stock = 1 where id = $1", [pCup]);
const staleOrder = await asUser(U.rohan, async () => {
  try {
    await q("select * from public.place_order($1, 'cod')", [rohanAddressId]);
    return null;
  } catch (error) {
    return error.message;
  }
});
check("place_order rejects quantity above current stock", /Only 1 of .*Clay Cup.* is available/i.test(staleOrder ?? ""), staleOrder ?? "no error");
check("failed place_order leaves cart intact", (await one("select quantity from public.cart_items where user_id = $1 and product_id = $2", [U.rohan, pCup]))?.quantity === 2);
check("failed place_order did not decrement stock", (await one("select stock from public.products where id = $1", [pCup]))?.stock === 1);

// Unapproved product already in cart
await q("update public.products set stock = 10 where id = $1", [pCup]);
await asUser(U.admin, async () => {
  await q("update public.products set status = 'archived' where id = $1", [pCup]);
});
const unavailable = await asUser(U.rohan, async () => {
  try {
    await q("select * from public.place_order($1, 'cod')", [rohanAddressId]);
    return "";
  } catch (error) {
    return error.message;
  }
});
check("place_order rejects product that was archived after adding to cart", /no longer available/i.test(unavailable), unavailable);
check("failed place_order leaves cart intact (2)", (await one("select count(*)::int as n from public.cart_items where user_id = $1", [U.rohan]))?.n === 1);
await asUser(U.admin, () => q("update public.products set status = 'approved' where id = $1", [pCup]));
await asUser(U.rohan, async () => {
  await q("delete from public.cart_items where user_id = $1", [U.rohan]);
});

/* ------------------------------------------------------------------ */
/* 11. Admin powers + approval rules                                  */
/* ------------------------------------------------------------------ */
await asUser(U.admin, async () => {
  const allOrders = await q("select count(*)::int as n from public.orders");
  check("admin sees all orders", allOrders[0].n >= 3, JSON.stringify(allOrders));
  const allSellers = await q("select count(*)::int as n from public.sellers");
  check("admin sees all sellers", allSellers[0].n === 4);
  const emails = await q("select email from public.profiles where id = $1", [U.kavya]);
  check("admin sees buyer profiles incl. email", emails[0]?.email === "buyer@gramkala.test");

  // Approve Priya
  await q("update public.sellers set verification_status = 'approved', verified_at = now() where id = $1", [priyaSeller]);
  check("admin approves pending seller", (await one("select verification_status from public.sellers where id = $1", [priyaSeller]))?.verification_status === "approved");

  // Pending product of approved seller -> approve
  await q("update public.products set status = 'approved' where id = $1", [pRunner]);
  check("admin approves pending product", (await one("select status from public.products where id = $1", [pRunner]))?.status === "approved");

  // Reject Kiran and make sure his product is hidden from the storefront afterwards.
  await q("update public.sellers set verification_status = 'rejected', verified_at = null where id = $1", [kiranSeller]);
  check("admin rejection clears verified_at", (await one("select verified_at from public.sellers where id = $1", [kiranSeller]))?.verified_at === null);
});

await asAnon(async () => {
  const slugs = (await q("select slug from public.products where slug = 'kiran-pot'")).map((r) => r.slug);
  check("product of rejected seller is hidden", slugs.length === 0);
});

// Approve a product whose seller is not approved -> trigger must refuse.
await q("update public.sellers set verification_status = 'pending' where id = $1", [kiranSeller]);
await q("update public.products set status = 'pending' where id = $1", [pKiran]);
await expectError(
  "admin cannot approve product of an unapproved seller",
  () => asUser(U.admin, () => q("update public.products set status = 'approved' where id = $1", [pKiran])),
  "verify the artisan",
);

// Editing rules for pending / rejected / approved products
await q("update public.sellers set verification_status = 'approved' where id = $1", [kiranSeller]);
await asUser(U.kiran, async () => {
  const res = await q("update public.products set title = 'Kiran Pot Edited' where id = $1 returning status", [pKiran]);
  check("editing a pending product keeps it pending", res[0]?.status === "pending", JSON.stringify(res));
});
await q("update public.products set status = 'rejected' where id = $1", [pKiran]);
await asUser(U.kiran, async () => {
  const res = await q("update public.products set title = 'Kiran Pot Resubmitted', status = 'pending' where id = $1 returning status", [pKiran]);
  check("editing a rejected product resubmits it as pending", res[0]?.status === "pending", JSON.stringify(res));
});
await q("update public.products set status = 'approved' where id = $1", [pKiran]);
await asUser(U.kiran, async () => {
  const res = await q("update public.products set title = 'Kiran Pot Approved Edit' where id = $1 returning status", [pKiran]);
  check("editing an approved product keeps it approved", res[0]?.status === "approved", JSON.stringify(res));
});

// Admin category + settings
await asUser(U.admin, async () => {
  const cat = await q("insert into public.categories (name, slug, emoji, description, sort_order) values ('Home Decor', 'home-decor', '🧺', 'Handmade decor accents.', 3) returning id");
  check("admin adds category", Number(cat[0]?.id) > 0);
  await q("update public.settings set value = '0.12' where key = 'commission_rate'");
  check("admin updates settings", (await one("select value from public.settings where key = 'commission_rate'"))?.value === "0.12");
  await q("update public.settings set value = '0.1' where key = 'commission_rate'");
});
await expectError(
  "seller cannot add categories",
  () => asUser(U.lakshmi, () => q("insert into public.categories (name, slug, emoji, description, sort_order) values ('Hack', 'hack', 'x', 'hack', 9)")),
  "row-level security",
);
await expectError(
  "buyer cannot update settings",
  () => asUser(U.kavya, () => q("update public.settings set value = '0' where key = 'commission_rate' returning key").then((r) => {
    if (r.length === 0) throw new Error("no rows updated");
  })),
  "no rows updated",
);

// Profile self-service
await asUser(U.kavya, async () => {
  await q("update public.profiles set name = 'Kavya Sharma' where id = $1", [U.kavya]);
  const r = await q("update public.profiles set name = 'Kavya S', role = 'admin' where id = $1 returning name, role", [U.kavya]);
  check("buyer can edit own name", r[0]?.name === "Kavya S");
  check("buyer cannot escalate own role", r[0]?.role === "buyer", JSON.stringify(r));
  const other = await q("update public.profiles set name = 'Hacked' where id = $1 returning id", [U.rohan]);
  check("buyer cannot edit other profiles", other.length === 0);
});

/* ------------------------------------------------------------------ */
/* 12. Storage policies                                               */
/* ------------------------------------------------------------------ */
await asUser(U.kavya, async () => {
  await q("insert into storage.objects (bucket_id, name, owner) values ('gramkala-images', $1, $2)", [`${U.kavya}/photo.jpg`, U.kavya]);
  check("user can upload into own folder", true);
  await expectError(
    "user cannot upload into someone else's folder",
    () => q("insert into storage.objects (bucket_id, name, owner) values ('gramkala-images', $1, $2)", [`${U.rohan}/photo.jpg`, U.kavya]),
    "row-level security",
  );
  const otherDelete = await q("delete from storage.objects where name = $1 returning id", [`${U.rohan}/photo.jpg`]);
  check("user cannot delete other folders' files", otherDelete.length === 0);
});
await asAnon(async () => {
  const objects = await q("select name from storage.objects");
  check("anon can read images bucket listing", objects.length === 1);
  await expectError(
    "anon cannot upload images",
    () => q("insert into storage.objects (bucket_id, name, owner) values ('gramkala-images', 'anon/x.jpg', null)"),
    "row-level security|permission denied",
  );
});

/* ------------------------------------------------------------------ */
console.log(`\n${passes} passed, ${failures} failed`);
await db.close();
process.exit(failures > 0 ? 1 : 0);
