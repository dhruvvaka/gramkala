import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShoppingBag, Store, Trash2, Truck } from "lucide-react";
import { Alert } from "@/components/alert";
import { EmptyState } from "@/components/empty-state";
import { Photo } from "@/components/media";
import { removeCartAction, updateCartAction } from "@/lib/actions/cart-actions";
import { requireBuyer } from "@/lib/auth";
import { getCartSummary } from "@/lib/cart";
import { FREE_SHIPPING_THRESHOLD_PAISE } from "@/lib/constants";
import { formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "Your Cart" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function CartPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireBuyer("/cart");
  const params = await searchParams;
  const errorMessage = typeof params.error === "string" ? params.error : "";
  const removed = params.removed === "1";

  const summary = getCartSummary(user.id);

  if (summary.items.length === 0) {
    return (
      <div className="wrap py-12 lg:py-16">
        <h1 className="font-display text-4xl font-semibold text-ink">Your Cart</h1>
        <div className="mt-3 max-w-xl space-y-3">
          {removed ? <Alert tone="success">Item removed from your cart.</Alert> : null}
          {errorMessage ? <Alert tone="error">{errorMessage}</Alert> : null}
        </div>
        <div className="mt-8">
          <EmptyState
            icon={ShoppingBag}
            title="Your cart is empty"
            description="Explore handloom, clay, jewellery and folk art made by rural women artisans — every purchase supports a real maker."
            action={
              <Link href="/products" className="btn btn-primary">
                Start Shopping
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="wrap py-10 lg:py-14">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/" className="transition-colors duration-150 hover:text-terracotta">
          Home
        </Link>{" "}
        / <span className="text-ink">Cart</span>
      </nav>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-semibold tracking-[-0.02em] text-ink sm:text-5xl">Your Cart</h1>
          <p className="mt-2 text-ink-soft">
            <span className="font-semibold text-ink tabular-nums">{summary.itemCount}</span>{" "}
            {summary.itemCount === 1 ? "item" : "items"} from{" "}
            <span className="font-semibold text-ink tabular-nums">{summary.sellerGroups.length}</span>{" "}
            {summary.sellerGroups.length === 1 ? "artisan" : "artisans"}
          </p>
        </div>
        <Link href="/products" className="btn btn-soft btn-sm">
          Continue Shopping
        </Link>
      </div>

      <div className="mt-6 space-y-3">
        {removed ? <Alert tone="success">Item removed from your cart.</Alert> : null}
        {errorMessage ? <Alert tone="error">{errorMessage}</Alert> : null}
        {summary.hasIssues ? (
          <Alert tone="info">
            Some items in your cart need attention (out of stock, unavailable or quantity above stock). Update or
            remove them below before checking out.
          </Alert>
        ) : null}
      </div>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          {summary.sellerGroups.map((group) => {
            const remainingForFree = FREE_SHIPPING_THRESHOLD_PAISE - group.subtotalPaise;
            return (
              <section key={group.sellerId} className="card overflow-hidden" aria-label={`Items from ${group.shopName}`}>
                <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-parchment/50 px-5 py-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-forest shadow-card">
                      <Store size={16} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Sold by</p>
                      <Link
                        href={`/artisans/${group.sellerSlug}`}
                        className="block truncate font-display text-lg leading-tight font-semibold text-ink transition-colors duration-150 hover:text-terracotta"
                      >
                        {group.shopName}
                      </Link>
                    </div>
                  </div>
                  <p
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      group.shippingFeePaise === 0
                        ? "bg-forest-soft text-forest-dark"
                        : "bg-mustard-soft text-[#7a5310]"
                    }`}
                  >
                    <Truck size={13} aria-hidden="true" />
                    {group.shippingFeePaise === 0
                      ? "Free shipping unlocked"
                      : `Add ${formatINR(remainingForFree)} more for free shipping`}
                  </p>
                </header>

                <ul className="divide-y divide-line/80">
                  {group.items.map((item) => {
                    const unavailable = item.status !== "approved";
                    const outOfStock = item.stock <= 0;
                    const maxQty = Math.min(Math.max(item.stock, 1), 10);
                    const overStock = item.quantity > item.stock && !outOfStock;
                    const quantityValue = Math.min(Math.max(item.quantity, 1), maxQty);
                    const canEdit = !unavailable && !outOfStock;

                    return (
                      <li key={item.productId} className="flex gap-4 p-4 sm:p-5">
                        <Link
                          href={`/products/${item.slug}`}
                          className="block h-28 w-[5.5rem] shrink-0 overflow-hidden rounded-2xl bg-sand focus-visible:outline-offset-4"
                          aria-label={`View ${item.title}`}
                        >
                          <Photo
                            src={item.imageUrl}
                            alt=""
                            width={220}
                            height={280}
                            className="h-full w-full object-cover"
                          />
                        </Link>

                        <div className="flex min-w-0 flex-1 flex-col">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h2 className="font-display text-base leading-snug font-semibold text-ink sm:text-lg">
                                <Link
                                  href={`/products/${item.slug}`}
                                  className="transition-colors duration-150 hover:text-terracotta"
                                >
                                  {item.title}
                                </Link>
                              </h2>
                              <p className="mt-1 text-sm text-muted tabular-nums">
                                {formatINR(item.pricePaise)} each
                              </p>
                            </div>
                            <p className="shrink-0 text-sm font-bold text-ink tabular-nums sm:text-base">
                              <span className="sr-only">Line total: </span>
                              {formatINR(item.pricePaise * item.quantity)}
                            </p>
                          </div>

                          {unavailable ? (
                            <p className="mt-2 text-sm font-semibold text-red-800">
                              No longer available — please remove this item.
                            </p>
                          ) : outOfStock ? (
                            <p className="mt-2 text-sm font-semibold text-red-800">
                              Out of stock — please remove this item.
                            </p>
                          ) : overStock ? (
                            <p className="mt-2 text-sm font-semibold text-red-800">
                              Only {item.stock} left. Please lower the quantity to continue.
                            </p>
                          ) : null}

                          <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                            {canEdit ? (
                              <form action={updateCartAction} className="flex items-center gap-2">
                                <input type="hidden" name="productId" value={item.productId} />
                                <label htmlFor={`qty-${item.productId}`} className="sr-only">
                                  Quantity for {item.title}
                                </label>
                                <select
                                  id={`qty-${item.productId}`}
                                  name="quantity"
                                  defaultValue={String(quantityValue)}
                                  className="field-sm w-20 py-1.5"
                                >
                                  {Array.from({ length: maxQty }, (_, index) => index + 1).map((value) => (
                                    <option key={value} value={value}>
                                      {value}
                                    </option>
                                  ))}
                                </select>
                                <button type="submit" className="btn btn-soft btn-sm">
                                  Update
                                </button>
                              </form>
                            ) : null}
                            <form action={removeCartAction}>
                              <input type="hidden" name="productId" value={item.productId} />
                              <button type="submit" className="btn btn-ghost btn-sm text-red-800 hover:bg-red-50">
                                <Trash2 size={14} aria-hidden="true" />
                                Remove
                              </button>
                            </form>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3.5 text-sm">
                  <span className="text-muted">Shipping from this artisan</span>
                  <span className="font-semibold text-ink tabular-nums">
                    {group.shippingFeePaise === 0 ? "Free" : formatINR(group.shippingFeePaise)}
                  </span>
                </footer>
              </section>
            );
          })}
        </div>

        <aside className="card p-5 sm:p-6 lg:sticky lg:top-24" aria-labelledby="cart-summary-heading">
          <h2 id="cart-summary-heading" className="font-display text-2xl font-semibold text-ink">
            Order Summary
          </h2>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-soft">
                Items subtotal <span className="text-muted tabular-nums">({summary.itemCount})</span>
              </dt>
              <dd className="font-semibold text-ink tabular-nums">{formatINR(summary.subtotalPaise)}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-soft">
                Shipping <span className="text-muted">({summary.sellerGroups.length} {summary.sellerGroups.length === 1 ? "artisan" : "artisans"})</span>
              </dt>
              <dd className="font-semibold text-ink tabular-nums">
                {summary.shippingTotalPaise === 0 ? "Free" : formatINR(summary.shippingTotalPaise)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-line pt-3.5">
              <dt className="font-display text-lg font-semibold text-ink">Total</dt>
              <dd className="font-display text-2xl font-semibold text-ink tabular-nums">
                {formatINR(summary.totalPaise)}
              </dd>
            </div>
          </dl>

          <p className="mt-4 flex items-start gap-2 rounded-2xl bg-parchment/80 px-3.5 py-3 text-xs leading-relaxed text-ink-soft">
            <Truck size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-forest" />
            <span>
              We charge flat {formatINR(4900)} shipping per artisan, and it’s free when that artisan’s items reach{" "}
              {formatINR(FREE_SHIPPING_THRESHOLD_PAISE)}. Totals are recalculated securely when you place the order.
            </span>
          </p>

          {summary.hasIssues ? (
            <button type="button" className="btn btn-primary btn-lg mt-5 w-full" disabled>
              Fix Cart to Checkout
            </button>
          ) : (
            <Link href="/checkout" className="btn btn-primary btn-lg mt-5 w-full">
              Proceed to Checkout
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          )}
          <p className="mt-3 text-center text-xs text-muted">
            Cash on Delivery or Demo UPI · No real money is charged
          </p>
        </aside>
      </div>
    </div>
  );
}
