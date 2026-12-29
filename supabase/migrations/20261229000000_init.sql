-- GramKala — initial Supabase schema, security rules and transactional RPCs.
--
-- What lives here:
--   1. Tables mirroring the marketplace domain (profiles, sellers, products, cart, orders, reviews...)
--   2. Security-definer helper functions used by RLS policies
--   3. Row Level Security: public catalog, per-buyer isolation, per-seller isolation, admin access
--   4. Atomic RPCs: place_order(), update_sub_order_status(), submit_review()
--   5. Storage bucket + policies for product / shop images
--
-- Applies cleanly to an empty Supabase project (Postgres 15+).
-- Money is always stored as integer paise. Demo payments only — no real money moves.

-- ===========================================================================
-- 1. Tables
-- ===========================================================================

-- Application profile for each Supabase Auth user. Never stores passwords.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 80),
  email text not null,
  role text not null default 'buyer' check (role in ('buyer', 'seller', 'admin')),
  created_at timestamptz not null default now()
);

create table public.sellers (
  id bigint generated always as identity primary key,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  shop_name text not null check (char_length(trim(shop_name)) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  craft_type text not null check (char_length(trim(craft_type)) between 2 and 60),
  village text,
  district text,
  state text not null check (char_length(trim(state)) between 2 and 60),
  story text not null check (char_length(trim(story)) between 30 and 1200),
  photo_url text,
  cover_url text,
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'approved', 'rejected')),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.categories (
  id bigint generated always as identity primary key,
  name text not null unique check (char_length(trim(name)) between 2 and 50),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  emoji text not null default '🧶',
  description text not null default '',
  image_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.products (
  id bigint generated always as identity primary key,
  seller_id bigint not null references public.sellers(id) on delete cascade,
  category_id bigint not null references public.categories(id),
  title text not null check (char_length(trim(title)) between 3 and 100),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null check (char_length(trim(description)) between 20 and 2000),
  price_paise integer not null check (price_paise > 0),
  mrp_paise integer check (mrp_paise is null or mrp_paise >= price_paise),
  stock integer not null default 0 check (stock >= 0),
  image_url text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cart_items (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id bigint not null references public.products(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  added_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table public.addresses (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Home',
  full_name text not null,
  phone text not null,
  line1 text not null,
  line2 text,
  city text not null,
  state text not null,
  pincode text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

-- One order per checkout. One sub_order per seller inside that order.
create table public.orders (
  id bigint generated always as identity primary key,
  order_number text not null unique,
  buyer_id uuid not null references auth.users(id),
  subtotal_paise integer not null check (subtotal_paise >= 0),
  shipping_total_paise integer not null check (shipping_total_paise >= 0),
  total_paise integer not null check (total_paise = subtotal_paise + shipping_total_paise),
  payment_method text not null check (payment_method in ('cod', 'demo_upi')),
  payment_status text not null check (payment_status in ('pending', 'paid')),
  address_json jsonb not null,
  created_at timestamptz not null default now()
);

create table public.sub_orders (
  id bigint generated always as identity primary key,
  order_id bigint not null references public.orders(id) on delete cascade,
  seller_id bigint not null references public.sellers(id),
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'packed', 'shipped', 'delivered', 'cancelled')),
  subtotal_paise integer not null check (subtotal_paise >= 0),
  shipping_fee_paise integer not null check (shipping_fee_paise >= 0),
  commission_paise integer not null check (commission_paise >= 0),
  seller_earning_paise integer not null
    check (seller_earning_paise = subtotal_paise - commission_paise),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sub_orders_one_per_seller_per_order unique (order_id, seller_id)
);

create table public.order_items (
  id bigint generated always as identity primary key,
  sub_order_id bigint not null references public.sub_orders(id) on delete cascade,
  product_id bigint not null references public.products(id),
  title_snapshot text not null,
  image_snapshot text not null,
  unit_price_paise integer not null check (unit_price_paise > 0),
  quantity integer not null check (quantity > 0),
  line_total_paise integer not null
    check (line_total_paise = unit_price_paise * quantity)
);

-- One review per order item, only for delivered items (enforced by RLS + helper below).
create table public.reviews (
  id bigint generated always as identity primary key,
  order_item_id bigint not null unique references public.order_items(id) on delete cascade,
  product_id bigint not null references public.products(id),
  buyer_id uuid not null references auth.users(id),
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(trim(body)) between 3 and 1000),
  created_at timestamptz not null default now()
);

create table public.settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

-- ===========================================================================
-- 2. Indexes
-- ===========================================================================

create index idx_sellers_verification on public.sellers (verification_status);
create index idx_products_status on public.products (status);
create index idx_products_seller on public.products (seller_id);
create index idx_products_category on public.products (category_id);
create index idx_cart_items_user on public.cart_items (user_id);
create index idx_addresses_user on public.addresses (user_id);
create index idx_orders_buyer on public.orders (buyer_id);
create index idx_sub_orders_order on public.sub_orders (order_id);
create index idx_sub_orders_seller on public.sub_orders (seller_id);
create index idx_order_items_sub_order on public.order_items (sub_order_id);
create index idx_reviews_product on public.reviews (product_id);
create index idx_reviews_buyer on public.reviews (buyer_id);

-- ===========================================================================
-- 3. Helper functions (all security definer so policies stay simple + fast)
-- ===========================================================================

-- Admin check used everywhere in RLS. Security definer avoids recursive RLS on profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- The seller row owned by the signed-in user, or null.
create or replace function public.current_seller_id()
returns bigint
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select id from public.sellers where user_id = auth.uid() limit 1;
$$;

create or replace function public.is_approved_seller(p_seller_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.sellers
    where id = p_seller_id and verification_status = 'approved'
  );
$$;

create or replace function public.buyer_owns_order(p_order_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.orders
    where id = p_order_id and buyer_id = auth.uid()
  );
$$;

create or replace function public.seller_has_sub_order(p_order_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.current_seller_id() is not null
     and exists (
       select 1 from public.sub_orders
       where order_id = p_order_id and seller_id = public.current_seller_id()
     );
$$;

create or replace function public.seller_has_order_from_buyer(p_buyer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.current_seller_id() is not null
     and exists (
       select 1
         from public.sub_orders so
         join public.orders o on o.id = so.order_id
        where so.seller_id = public.current_seller_id()
          and o.buyer_id = p_buyer_id
     );
$$;

create or replace function public.buyer_has_order_with_seller(p_seller_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
     and exists (
       select 1
         from public.sub_orders so
         join public.orders o on o.id = so.order_id
        where so.seller_id = p_seller_id
          and o.buyer_id = auth.uid()
     );
$$;

-- Buyer owns the order, seller owns the sub-order, or caller is admin.
create or replace function public.can_view_sub_order(p_sub_order_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
      from public.sub_orders so
      join public.orders o on o.id = so.order_id
     where so.id = p_sub_order_id
       and (
         o.buyer_id = auth.uid()
         or so.seller_id = public.current_seller_id()
         or public.is_admin()
       )
  );
$$;

-- True only when this order item belongs to the caller, its sub-order is delivered,
-- and the product id matches. Reviews are unique per order_item_id, so this also
-- enforces "one review per item".
create or replace function public.can_review_order_item(p_order_item_id bigint, p_product_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select auth.uid() is not null
     and exists (
       select 1
         from public.order_items oi
         join public.sub_orders so on so.id = oi.sub_order_id
         join public.orders o on o.id = so.order_id
        where oi.id = p_order_item_id
          and oi.product_id = p_product_id
          and o.buyer_id = auth.uid()
          and so.status = 'delivered'
     );
$$;

-- ===========================================================================
-- 4. Triggers
-- ===========================================================================

-- 4.1 Auto-create a profile when a Supabase Auth user signs up.
-- Role from user metadata is limited to buyer/seller; admins are promoted explicitly.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_name text;
  v_role text;
begin
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), 'User');
  if char_length(v_name) < 2 then
    v_name := 'User';
  end if;
  v_name := left(v_name, 80);

  v_role := case
    when new.raw_user_meta_data ->> 'role' = 'seller' then 'seller'
    else 'buyer'
  end;

  insert into public.profiles (id, name, email, role)
  values (new.id, v_name, coalesce(lower(new.email), ''), v_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for any auth users that already exist.
insert into public.profiles (id, name, email, role)
select
  u.id,
  left(
    case
      when char_length(coalesce(nullif(trim(u.raw_user_meta_data ->> 'name'), ''), 'User')) < 2 then 'User'
      else coalesce(nullif(trim(u.raw_user_meta_data ->> 'name'), ''), 'User')
    end,
    80
  ),
  coalesce(lower(u.email), ''),
  case when u.raw_user_meta_data ->> 'role' = 'seller' then 'seller' else 'buyer' end
from auth.users u
on conflict (id) do nothing;

-- 4.2 Keep updated_at fresh on mutable tables.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create trigger sub_orders_set_updated_at
  before update on public.sub_orders
  for each row execute function public.set_updated_at();

create trigger settings_set_updated_at
  before update on public.settings
  for each row execute function public.set_updated_at();

-- 4.3 Profiles: users may edit their own name, never their role, email or id.
create or replace function public.profiles_before_update()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.id := old.id;
    new.role := old.role;
    new.email := old.email;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

create trigger profiles_before_update
  before update on public.profiles
  for each row execute function public.profiles_before_update();

-- 4.4 Sellers: identity fields are immutable; only admins change verification.
create or replace function public.sellers_before_update()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.user_id := old.user_id;
  new.slug := old.slug;
  new.created_at := old.created_at;

  if auth.uid() is not null and not public.is_admin() then
    new.verification_status := old.verification_status;
    new.verified_at := old.verified_at;
  end if;
  return new;
end;
$$;

create trigger sellers_before_update
  before update on public.sellers
  for each row execute function public.sellers_before_update();

-- 4.5 Products: sellers can only submit pending products and resubmit rejected
-- ones. Approval / rejection is admin-only, and a product can only be approved
-- when its artisan is approved. Editing any product follows the server rules.
create or replace function public.products_before_write()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null and not public.is_admin() then
      new.status := 'pending';
    end if;
    if new.status = 'approved' and not public.is_approved_seller(new.seller_id) then
      raise exception 'Verify the artisan before approving their products.';
    end if;
    return new;
  end if;

  if new.status = 'approved'
     and new.status is distinct from old.status
     and not public.is_approved_seller(new.seller_id) then
    raise exception 'Verify the artisan before approving their products.';
  end if;

  if auth.uid() is not null and not public.is_admin() then
    new.seller_id := old.seller_id;
    new.created_at := old.created_at;
    new.slug := old.slug;

    if old.status = 'archived' then
      raise exception 'Archived products cannot be edited.';
    end if;

    if new.status is distinct from old.status then
      if new.status = 'archived' then
        null; -- archiving is allowed
      elsif new.status = 'pending' and old.status in ('pending', 'rejected') then
        null; -- editing a pending / rejected product resubmits it
      else
        raise exception 'Only an admin can approve or reject products.';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger products_before_write
  before insert or update on public.products
  for each row execute function public.products_before_write();

-- 4.6 Only one default address per buyer.
create or replace function public.addresses_enforce_single_default()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.is_default then
    update public.addresses
       set is_default = false
     where user_id = new.user_id
       and id <> new.id
       and is_default = true;
  end if;
  return new;
end;
$$;

create trigger addresses_enforce_single_default
  after insert or update of is_default on public.addresses
  for each row execute function public.addresses_enforce_single_default();

-- ===========================================================================
-- 5. Row Level Security
-- ===========================================================================

alter table public.profiles enable row level security;
alter table public.sellers enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.cart_items enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.sub_orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reviews enable row level security;
alter table public.settings enable row level security;

-- ---- profiles -------------------------------------------------------------
create policy profiles_select_own on public.profiles
  for select to authenticated
  using (id = auth.uid());

create policy profiles_select_admin on public.profiles
  for select to authenticated
  using (public.is_admin());

-- Sellers see the name / email of buyers who have ordered from their shop.
create policy profiles_select_seller_buyer on public.profiles
  for select to authenticated
  using (public.seller_has_order_from_buyer(id));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy profiles_update_admin on public.profiles
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Public directory of display names for reviews and order pages.
-- Security definer view: exposes only id, name and role (never email).
create or replace view public.public_profiles
with (security_barrier = true) as
  select id, name, role from public.profiles;

-- ---- sellers --------------------------------------------------------------
create policy sellers_select_public on public.sellers
  for select to anon, authenticated
  using (verification_status = 'approved');

create policy sellers_select_own on public.sellers
  for select to authenticated
  using (user_id = auth.uid());

create policy sellers_select_admin on public.sellers
  for select to authenticated
  using (public.is_admin());

-- Buyers can still see the shop name for artisans they have ordered from.
create policy sellers_select_order_participant on public.sellers
  for select to authenticated
  using (public.buyer_has_order_with_seller(id));

create policy sellers_insert_self on public.sellers
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and public.current_app_role() = 'seller'
    and verification_status = 'pending'
    and verified_at is null
  );

create policy sellers_update_own on public.sellers
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy sellers_update_admin on public.sellers
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---- categories -----------------------------------------------------------
create policy categories_select_public on public.categories
  for select to anon, authenticated
  using (true);

create policy categories_insert_admin on public.categories
  for insert to authenticated
  with check (public.is_admin());

create policy categories_update_admin on public.categories
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy categories_delete_admin on public.categories
  for delete to authenticated
  using (public.is_admin());

-- ---- products -------------------------------------------------------------
-- Storefront: only approved products from approved sellers.
create policy products_select_public on public.products
  for select to anon, authenticated
  using (status = 'approved' and public.is_approved_seller(seller_id));

create policy products_select_seller on public.products
  for select to authenticated
  using (seller_id = public.current_seller_id());

create policy products_select_admin on public.products
  for select to authenticated
  using (public.is_admin());

create policy products_insert_seller on public.products
  for insert to authenticated
  with check (
    seller_id = public.current_seller_id()
    and public.is_approved_seller(seller_id)
    and status = 'pending'
  );

create policy products_insert_admin on public.products
  for insert to authenticated
  with check (public.is_admin());

create policy products_update_seller on public.products
  for update to authenticated
  using (seller_id = public.current_seller_id())
  with check (seller_id = public.current_seller_id());

create policy products_update_admin on public.products
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---- cart_items -----------------------------------------------------------
create policy cart_items_own on public.cart_items
  for all to authenticated
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.products p
      where p.id = product_id
        and p.status = 'approved'
        and public.is_approved_seller(p.seller_id)
        and p.stock >= quantity
    )
  );

-- ---- addresses ------------------------------------------------------------
create policy addresses_own on public.addresses
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy addresses_select_admin on public.addresses
  for select to authenticated
  using (public.is_admin());

-- ---- orders ---------------------------------------------------------------
-- No INSERT / UPDATE / DELETE policies: orders are only written by place_order().
create policy orders_select_buyer on public.orders
  for select to authenticated
  using (buyer_id = auth.uid());

create policy orders_select_seller on public.orders
  for select to authenticated
  using (public.seller_has_sub_order(id));

create policy orders_select_admin on public.orders
  for select to authenticated
  using (public.is_admin());

-- ---- sub_orders -----------------------------------------------------------
-- No direct write policies: fulfilment goes through update_sub_order_status().
create policy sub_orders_select_seller on public.sub_orders
  for select to authenticated
  using (seller_id = public.current_seller_id());

create policy sub_orders_select_buyer on public.sub_orders
  for select to authenticated
  using (public.buyer_owns_order(order_id));

create policy sub_orders_select_admin on public.sub_orders
  for select to authenticated
  using (public.is_admin());

-- ---- order_items ----------------------------------------------------------
create policy order_items_select_participant on public.order_items
  for select to authenticated
  using (public.can_view_sub_order(sub_order_id));

-- ---- reviews --------------------------------------------------------------
create policy reviews_select_public on public.reviews
  for select to anon, authenticated
  using (true);

create policy reviews_insert_buyer on public.reviews
  for insert to authenticated
  with check (
    buyer_id = auth.uid()
    and public.can_review_order_item(order_item_id, product_id)
  );

-- ---- settings -------------------------------------------------------------
create policy settings_select_public on public.settings
  for select to anon, authenticated
  using (true);

create policy settings_admin_all on public.settings
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ===========================================================================
-- 6. Transactional RPCs
-- ===========================================================================

-- place_order(): the ONLY way to create an order.
-- Locks products, re-validates status + stock, recomputes every total from
-- database prices, snapshots commission and shipping per seller, decrements
-- stock and clears the cart — all atomically in one transaction.
create or replace function public.place_order(
  p_address_id bigint,
  p_payment_method text
)
returns table (
  order_id bigint,
  order_number text,
  payment_method text
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_buyer uuid := auth.uid();
  v_addr public.addresses%rowtype;
  v_item record;
  v_item_count integer := 0;
  v_reserved integer := 0;
  v_commission_rate numeric;
  v_flat_shipping integer;
  v_free_shipping_threshold integer;
  v_subtotal integer;
  v_shipping_total integer;
  v_payment_status text;
  v_order_id bigint;
  v_order_number text;
  v_year integer;
  v_seq integer;
  v_candidate text;
begin
  if v_buyer is null then
    raise exception 'Please sign in to place an order.';
  end if;

  if p_payment_method is null or p_payment_method not in ('cod', 'demo_upi') then
    raise exception 'Please choose a valid payment method.';
  end if;

  -- Serialise checkouts for the same buyer so a double-click can't create two orders.
  perform pg_advisory_xact_lock(hashtextextended('gramkala:cart:' || v_buyer::text, 0));

  select * into v_addr
    from public.addresses
   where id = p_address_id and user_id = v_buyer;
  if not found then
    raise exception 'Please choose a valid delivery address.';
  end if;

  select coalesce((select value::numeric from public.settings where key = 'commission_rate'), 0.10)
    into v_commission_rate;
  select coalesce((select value::integer from public.settings where key = 'flat_shipping_paise'), 4900)
    into v_flat_shipping;
  select coalesce((select value::integer from public.settings where key = 'free_shipping_threshold_paise'), 99900)
    into v_free_shipping_threshold;

  -- Lock every product in the buyer's cart before validating stock.
  for v_item in
    select p.id as product_id, p.title, p.stock, p.status as product_status,
           s.verification_status as seller_status, ci.quantity
      from public.cart_items ci
      join public.products p on p.id = ci.product_id
      join public.sellers s on s.id = p.seller_id
     where ci.user_id = v_buyer
     order by s.id, ci.added_at
     for update of p
  loop
    if v_item.product_status <> 'approved' or v_item.seller_status <> 'approved' then
      raise exception '% is no longer available. Please remove it from your cart.',
        '“' || v_item.title || '”';
    end if;

    if v_item.quantity <= 0 or v_item.quantity > v_item.stock then
      raise exception 'Only % of % % available. Please update your cart.',
        v_item.stock,
        '“' || v_item.title || '”',
        case when v_item.stock = 1 then 'is' else 'are' end;
    end if;

    v_item_count := v_item_count + 1;
  end loop;

  if v_item_count = 0 then
    raise exception 'Your cart is empty.';
  end if;

  -- Per-seller totals: flat shipping below the threshold, 10% commission (rounded).
  drop table if exists pg_temp._gk_order_groups;
  create temp table _gk_order_groups (
    seller_id bigint primary key,
    subtotal_paise integer not null,
    shipping_fee_paise integer not null,
    commission_paise integer not null,
    seller_earning_paise integer not null
  ) on commit drop;

  insert into _gk_order_groups (seller_id, subtotal_paise, shipping_fee_paise, commission_paise, seller_earning_paise)
  select
    g.seller_id,
    g.subtotal_paise,
    g.shipping_fee_paise,
    g.commission_paise,
    g.subtotal_paise - g.commission_paise
  from (
    select
      p.seller_id,
      sum(p.price_paise * ci.quantity)::integer as subtotal_paise,
      case
        when sum(p.price_paise * ci.quantity) >= v_free_shipping_threshold then 0
        else v_flat_shipping
      end as shipping_fee_paise,
      round(sum(p.price_paise * ci.quantity) * v_commission_rate)::integer as commission_paise
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    where ci.user_id = v_buyer
    group by p.seller_id
  ) g;

  select coalesce(sum(subtotal_paise), 0)::integer,
         coalesce(sum(shipping_fee_paise), 0)::integer
    into v_subtotal, v_shipping_total
    from _gk_order_groups;

  -- Human-friendly sequential number, e.g. GK-2026-1004.
  perform pg_advisory_xact_lock(hashtextextended('gramkala:order_number', 0));
  v_year := extract(year from now())::integer;
  select count(*)::integer + 1001 into v_seq from public.orders;
  loop
    v_candidate := 'GK-' || v_year || '-' || v_seq;
    exit when not exists (select 1 from public.orders o where o.order_number = v_candidate);
    v_seq := v_seq + 1;
  end loop;
  v_order_number := v_candidate;

  v_payment_status := case when p_payment_method = 'demo_upi' then 'paid' else 'pending' end;

  insert into public.orders (
    order_number, buyer_id, subtotal_paise, shipping_total_paise, total_paise,
    payment_method, payment_status, address_json
  ) values (
    v_order_number, v_buyer, v_subtotal, v_shipping_total, v_subtotal + v_shipping_total,
    p_payment_method, v_payment_status,
    jsonb_build_object(
      'label', v_addr.label,
      'fullName', v_addr.full_name,
      'phone', v_addr.phone,
      'line1', v_addr.line1,
      'line2', v_addr.line2,
      'city', v_addr.city,
      'state', v_addr.state,
      'pincode', v_addr.pincode
    )
  )
  returning id into v_order_id;

  insert into public.sub_orders (
    order_id, seller_id, status, subtotal_paise, shipping_fee_paise,
    commission_paise, seller_earning_paise
  )
  select v_order_id, seller_id, 'pending', subtotal_paise, shipping_fee_paise,
         commission_paise, seller_earning_paise
    from _gk_order_groups
   order by seller_id;

  insert into public.order_items (
    sub_order_id, product_id, title_snapshot, image_snapshot,
    unit_price_paise, quantity, line_total_paise
  )
  select so.id, p.id, p.title, p.image_url, p.price_paise, ci.quantity, p.price_paise * ci.quantity
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    join public.sub_orders so on so.order_id = v_order_id and so.seller_id = p.seller_id
   where ci.user_id = v_buyer;

  -- Decrement stock after re-checking availability (products are locked above).
  update public.products p
     set stock = p.stock - ci.quantity,
         updated_at = now()
    from public.cart_items ci
   where p.id = ci.product_id
     and ci.user_id = v_buyer
     and p.stock >= ci.quantity;
  get diagnostics v_reserved = row_count;

  if v_reserved <> v_item_count then
    raise exception 'Could not reserve stock for every item in your cart. Please try again.';
  end if;

  delete from public.cart_items where user_id = v_buyer;

  return query select v_order_id, v_order_number, p_payment_method;
end;
$$;

-- update_sub_order_status(): a seller advances or cancels their own sub-order.
-- Cancelling restores stock. Delivering the last COD sub-order marks the order paid.
create or replace function public.update_sub_order_status(
  p_sub_order_id bigint,
  p_action text
)
returns table (
  sub_order_id bigint,
  status text,
  message text
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_seller_id bigint := public.current_seller_id();
  v_so record;
  v_next text;
  v_status_labels constant jsonb := jsonb_build_object(
    'pending', 'new order',
    'accepted', 'accepted',
    'packed', 'packed',
    'shipped', 'shipped',
    'delivered', 'delivered',
    'cancelled', 'cancelled'
  );
begin
  if public.current_app_role() <> 'seller' or v_seller_id is null then
    raise exception 'Only the artisan for this order can update it.';
  end if;

  if not public.is_approved_seller(v_seller_id) then
    raise exception 'Please wait for admin approval before managing orders.';
  end if;

  if p_action not in ('advance', 'cancel') then
    raise exception 'Invalid order action.';
  end if;

  select so.id, so.order_id, so.seller_id, so.status, o.payment_method, o.payment_status
    into v_so
    from public.sub_orders so
    join public.orders o on o.id = so.order_id
   where so.id = p_sub_order_id and so.seller_id = v_seller_id
   for update of so;

  if not found then
    raise exception 'That order could not be found in your shop.';
  end if;

  if p_action = 'cancel' then
    if v_so.status not in ('pending', 'accepted', 'packed') then
      raise exception 'An order that is already % can''t be cancelled.',
        v_status_labels ->> v_so.status;
    end if;

    update public.products p
       set stock = p.stock + oi.quantity,
           updated_at = now()
      from public.order_items oi
     where oi.sub_order_id = p_sub_order_id
       and p.id = oi.product_id;

    update public.sub_orders
       set status = 'cancelled', updated_at = now()
     where id = p_sub_order_id;

    return query select p_sub_order_id, 'cancelled'::text, 'Order cancelled and stock restored.'::text;
    return;
  end if;

  -- advance
  v_next := case v_so.status
    when 'pending' then 'accepted'
    when 'accepted' then 'packed'
    when 'packed' then 'shipped'
    when 'shipped' then 'delivered'
    else null
  end;

  if v_next is null then
    raise exception 'This order is already %.',
      case when v_so.status = 'cancelled' then 'cancelled' else 'delivered' end;
  end if;

  update public.sub_orders
     set status = v_next, updated_at = now()
   where id = p_sub_order_id;

  if v_next = 'delivered' and v_so.payment_method = 'cod' and v_so.payment_status = 'pending' then
    if not exists (
      select 1 from public.sub_orders so
       where so.order_id = v_so.order_id
         and so.status not in ('delivered', 'cancelled')
    ) then
      update public.orders set payment_status = 'paid' where id = v_so.order_id;
    end if;
  end if;

  return query
    select p_sub_order_id,
           v_next,
           case
             when v_next = 'delivered' then 'Marked as delivered. The buyer can now leave a review.'
             else 'Order marked as ' || v_next || '.'
           end;
end;
$$;

-- submit_review(): buyer reviews a delivered order item, once.
-- The RLS insert policy enforces the same rules; this RPC adds friendly errors.
create or replace function public.submit_review(
  p_order_item_id bigint,
  p_rating integer,
  p_body text
)
returns table (
  review_id bigint,
  message text
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_buyer uuid := auth.uid();
  v_item record;
  v_body text := trim(coalesce(p_body, ''));
  v_review_id bigint;
begin
  if v_buyer is null then
    raise exception 'Please sign in to leave a review.';
  end if;

  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Please choose a rating from 1 to 5 stars.';
  end if;

  if char_length(v_body) < 3 then
    raise exception 'Please write a few words about the product.';
  end if;

  if char_length(v_body) > 1000 then
    raise exception 'Please keep your review under 1000 characters.';
  end if;

  select oi.id, oi.product_id, o.buyer_id, so.status
    into v_item
    from public.order_items oi
    join public.sub_orders so on so.id = oi.sub_order_id
    join public.orders o on o.id = so.order_id
   where oi.id = p_order_item_id;

  if not found or v_item.buyer_id <> v_buyer then
    raise exception 'We couldn''t find that purchase in your orders.';
  end if;

  if v_item.status <> 'delivered' then
    raise exception 'You can review this item once it has been delivered.';
  end if;

  if exists (select 1 from public.reviews where order_item_id = p_order_item_id) then
    raise exception 'You''ve already reviewed this item.';
  end if;

  begin
    insert into public.reviews (order_item_id, product_id, buyer_id, rating, body)
    values (p_order_item_id, v_item.product_id, v_buyer, p_rating, v_body)
    returning id into v_review_id;
  exception
    when unique_violation then
      raise exception 'You''ve already reviewed this item.';
  end;

  return query select v_review_id, 'Thank you! Your review is now live.'::text;
end;
$$;

-- ===========================================================================
-- 7. Default settings
-- ===========================================================================

insert into public.settings (key, value) values
  ('commission_rate', '0.1'),
  ('flat_shipping_paise', '4900'),
  ('free_shipping_threshold_paise', '99900')
on conflict (key) do nothing;

-- ===========================================================================
-- 8. Privileges (RLS is the gate; grants only make the tables reachable)
-- ===========================================================================

grant usage on schema public to anon, authenticated, service_role;

grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

grant usage, select on all sequences in schema public to authenticated, service_role;

grant execute on all functions in schema public to anon, authenticated, service_role;

grant select on public.public_profiles to anon, authenticated, service_role;

-- ===========================================================================
-- 9. Storage — product and shop photos
-- ===========================================================================
-- Bucket is public-read; files live under "<auth-user-id>/<filename>" and only
-- their owner can upload / replace / delete them.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'gramkala-images',
  'gramkala-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy gramkala_images_public_read on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'gramkala-images');

create policy gramkala_images_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'gramkala-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy gramkala_images_owner_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'gramkala-images'
    and owner = auth.uid()
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'gramkala-images'
    and owner = auth.uid()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy gramkala_images_owner_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'gramkala-images'
    and owner = auth.uid()
    and (storage.foldername(name))[1] = auth.uid()::text
  );
