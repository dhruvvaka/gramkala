import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronDown, MapPin } from "lucide-react";
import { AddressForm } from "@/components/address-form";
import { CheckoutForm } from "@/components/checkout-form";
import { requireBuyer } from "@/lib/auth";
import { getCartSummary } from "@/lib/cart";
import { listAddresses } from "@/lib/orders";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await requireBuyer("/checkout");
  const summary = getCartSummary(user.id);

  if (summary.items.length === 0) redirect("/cart");
  if (summary.hasIssues) {
    redirect(`/cart?error=${encodeURIComponent("Please fix the items marked in your cart before checking out.")}`);
  }

  const addresses = listAddresses(user.id);

  return (
    <div className="wrap py-10 lg:py-14">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/cart" className="transition-colors duration-150 hover:text-terracotta">
          Cart
        </Link>{" "}
        / <span className="text-ink">Checkout</span>
      </nav>
      <div className="mt-4">
        <p className="eyebrow">Almost there</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink sm:text-5xl">
          Checkout
        </h1>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Confirm your delivery address and payment method. We’ll split your order by artisan automatically — each
          maker gets their own sub-order.
        </p>
      </div>

      <details className="card group mt-7" open={addresses.length === 0}>
        <summary className="flex items-center justify-between gap-4 rounded-3xl px-5 py-4 sm:px-6">
          <span className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-parchment text-forest">
              <MapPin size={17} aria-hidden="true" />
            </span>
            <span>
              <span className="block font-display text-lg leading-tight font-semibold text-ink sm:text-xl">
                {addresses.length === 0 ? "Add Your Delivery Address" : "Add a New Address"}
              </span>
              <span className="block text-xs text-muted">
                {addresses.length === 0
                  ? "You need one saved address to place your first order."
                  : "Delivering somewhere else? Save another address here."}
              </span>
            </span>
          </span>
          <ChevronDown
            size={20}
            aria-hidden="true"
            className="shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
          />
        </summary>
        <div className="border-t border-line px-5 py-5 sm:px-6 sm:py-6">
          <AddressForm isFirstAddress={addresses.length === 0} />
        </div>
      </details>

      <div className="mt-8">
        <CheckoutForm addresses={addresses} summary={summary} />
      </div>
    </div>
  );
}
