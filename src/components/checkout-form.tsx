"use client";

import { useActionState } from "react";
import { Banknote, CreditCard, LockKeyhole, MapPin } from "lucide-react";
import { placeOrderAction } from "@/lib/actions/checkout-actions";
import { initialActionState } from "@/lib/actions/state";
import { formatINR } from "@/lib/format";
import type { Address, CartSummary } from "@/lib/types";
import { Alert } from "./alert";
import { Badge } from "./badges";
import { Photo } from "./media";
import { SubmitButton } from "./submit-button";

interface CheckoutFormProps {
  addresses: Address[];
  summary: CartSummary;
}

const cardClass =
  "flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-[#fffdf8] p-4 transition-colors duration-150 hover:border-terracotta/50 has-[:checked]:border-terracotta has-[:checked]:bg-terracotta-soft/50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-terracotta/60 has-[:focus-visible]:ring-offset-2";

export function CheckoutForm({ addresses, summary }: CheckoutFormProps) {
  const [state, formAction] = useActionState(placeOrderAction, initialActionState);

  return (
    <form action={formAction} className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-6">
        {/* 1. Address */}
        <section className="card p-5 sm:p-6" aria-labelledby="checkout-address-heading">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-forest text-sm font-bold text-cream">
              1
            </span>
            <h2 id="checkout-address-heading" className="font-display text-xl font-semibold text-ink sm:text-2xl">
              Delivery Address
            </h2>
          </div>

          {addresses.length === 0 ? (
            <p className="mt-4 text-sm leading-relaxed text-muted">
              You don’t have a saved address yet. Add one using the <strong className="text-ink">Add a New Address</strong>{" "}
              form above, then it will appear here for this order.
            </p>
          ) : (
            <fieldset className="mt-5">
              <legend className="sr-only">Choose a delivery address</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {addresses.map((address, index) => (
                  <label key={address.id} className={cardClass}>
                    <input
                      type="radio"
                      name="addressId"
                      value={address.id}
                      defaultChecked={index === 0}
                      required
                      className="mt-1 h-4 w-4 shrink-0 accent-[#b4532a]"
                    />
                    <span className="min-w-0 text-sm">
                      <span className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                        {address.label}
                        {address.isDefault ? <Badge tone="forest">Default</Badge> : null}
                      </span>
                      <span className="mt-1 block text-ink-soft">{address.fullName}</span>
                      <span className="mt-0.5 block break-words text-muted">
                        {address.line1}
                        {address.line2 ? `, ${address.line2}` : ""}, {address.city}, {address.state} —{" "}
                        {address.pincode}
                      </span>
                      <span className="mt-0.5 block text-muted tabular-nums">Phone: {address.phone}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
        </section>

        {/* 2. Payment */}
        <section className="card p-5 sm:p-6" aria-labelledby="checkout-payment-heading">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-forest text-sm font-bold text-cream">
              2
            </span>
            <h2 id="checkout-payment-heading" className="font-display text-xl font-semibold text-ink sm:text-2xl">
              Payment Method
            </h2>
          </div>

          <div className="mt-4">
            <Alert tone="info">
              This is a college project demo — no real payment is processed. Demo UPI is simulated and COD is a
              demo order.
            </Alert>
          </div>

          <fieldset className="mt-5">
            <legend className="sr-only">Choose a payment method</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={cardClass}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  defaultChecked
                  className="mt-1 h-4 w-4 shrink-0 accent-[#b4532a]"
                />
                <span className="min-w-0 text-sm">
                  <span className="flex items-center gap-2 font-semibold text-ink">
                    <Banknote size={18} aria-hidden="true" className="text-forest" />
                    Cash on Delivery
                  </span>
                  <span className="mt-1.5 block leading-relaxed text-muted">
                    Pay in cash or UPI to the delivery partner when your order arrives. Please keep exact change
                    ready.
                  </span>
                </span>
              </label>

              <label className={cardClass}>
                <input
                  type="radio"
                  name="paymentMethod"
                  value="demo_upi"
                  className="mt-1 h-4 w-4 shrink-0 accent-[#b4532a]"
                />
                <span className="min-w-0 text-sm">
                  <span className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                    <CreditCard size={18} aria-hidden="true" className="text-forest" />
                    Demo UPI
                    <Badge tone="amber">Demo only</Badge>
                  </span>
                  <span className="mt-1.5 block leading-relaxed text-muted">
                    Simulates a successful UPI payment instantly so you can see the paid-order flow. No real money
                    moves and no UPI app opens.
                  </span>
                </span>
              </label>
            </div>
          </fieldset>
        </section>

        <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-muted">
          <LockKeyhole size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-forest" />
          Prices, stock, shipping and commission are validated and recalculated on the server when you place the
          order. Client-side values are never trusted.
        </p>
      </div>

      {/* 3. Summary + submit */}
      <aside className="card p-5 sm:p-6 lg:sticky lg:top-24" aria-labelledby="checkout-summary-heading">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-forest text-sm font-bold text-cream">
            3
          </span>
          <h2 id="checkout-summary-heading" className="font-display text-xl font-semibold text-ink sm:text-2xl">
            Review &amp; Place Order
          </h2>
        </div>

        <ul className="mt-5 space-y-4">
          {summary.sellerGroups.map((group) => (
            <li key={group.sellerId}>
              <p className="flex items-center justify-between gap-2 text-xs font-bold tracking-[0.1em] text-muted uppercase">
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <MapPin size={13} aria-hidden="true" className="shrink-0" />
                  <span className="truncate">{group.shopName}</span>
                </span>
                <span className="shrink-0 font-semibold tracking-normal normal-case">
                  {group.shippingFeePaise === 0 ? "Free shipping" : `+ ${formatINR(group.shippingFeePaise)} shipping`}
                </span>
              </p>
              <ul className="mt-2.5 space-y-2.5">
                {group.items.map((item) => (
                  <li key={item.productId} className="flex items-center gap-3">
                    <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-sand">
                      <Photo src={item.imageUrl} alt="" width={80} height={96} className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{item.title}</p>
                      <p className="text-xs text-muted tabular-nums">
                        Qty {item.quantity} × {formatINR(item.pricePaise)}
                      </p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold text-ink tabular-nums">
                      {formatINR(item.pricePaise * item.quantity)}
                    </p>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>

        <dl className="mt-5 space-y-2.5 border-t border-line pt-4 text-sm">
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
          <div className="flex items-center justify-between gap-4 border-t border-line pt-3">
            <dt className="font-display text-lg font-semibold text-ink">Total to Pay</dt>
            <dd className="font-display text-2xl font-semibold text-ink tabular-nums">
              {formatINR(summary.totalPaise)}
            </dd>
          </div>
        </dl>

        <div aria-live="polite" className="mt-4 empty:hidden">
          {state.error ? <Alert tone="error">{state.error}</Alert> : null}
        </div>

        <SubmitButton
          className="btn btn-primary btn-lg mt-5 w-full"
          pendingLabel="Placing Your Order…"
          disabled={addresses.length === 0}
        >
          Place Order · {formatINR(summary.totalPaise)}
        </SubmitButton>
        {addresses.length === 0 ? (
          <p className="mt-2 text-center text-xs font-medium text-terracotta-dark">
            Add a delivery address above to enable placing your order.
          </p>
        ) : (
          <p className="mt-3 text-center text-xs leading-relaxed text-muted">
            Each artisan receives their own sub-order and packs their pieces separately.
          </p>
        )}
      </aside>
    </form>
  );
}
