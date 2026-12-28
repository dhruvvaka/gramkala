import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheck, MapPin, Receipt, Truck } from "lucide-react";
import { Alert } from "@/components/alert";
import { Badge, OrderStatusBadge, SubOrderStatusBadge } from "@/components/badges";
import { Photo } from "@/components/media";
import { RatingStars } from "@/components/rating-stars";
import { ReviewForm } from "@/components/review-form";
import { requireBuyer } from "@/lib/auth";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatDate, formatDateTime, formatINR } from "@/lib/format";
import { getOrderForBuyer } from "@/lib/orders";

export const metadata: Metadata = { title: "Order Details" };

interface OrderPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function OrderDetailPage({ params, searchParams }: OrderPageProps) {
  const user = await requireBuyer("/account/orders");
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) notFound();

  const order = getOrderForBuyer(orderId, user.id);
  if (!order) notFound();

  const query = await searchParams;
  const justPlaced = query.placed === "1";
  const { address } = order;

  return (
    <div className="wrap py-10 lg:py-14">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <li>
            <Link href="/account/orders" className="transition-colors duration-150 hover:text-terracotta">
              My Orders
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-ink">
            {order.orderNumber}
          </li>
        </ol>
      </nav>

      {justPlaced ? (
        <div className="mt-6">
          <Alert tone="success" className="p-5">
            <p className="font-display text-xl leading-snug font-semibold">
              Thank you! Your order {order.orderNumber} is placed.
            </p>
            <p className="mt-1 text-sm">
              Each artisan has received their own sub-order and will confirm it shortly. You can follow every
              step on this page.
            </p>
          </Alert>
        </div>
      ) : null}

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Order</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-4xl">
            {order.orderNumber}
          </h1>
          <p className="mt-2 text-sm text-muted">
            Placed on {formatDateTime(order.createdAt)} · {order.subOrders.length}{" "}
            {order.subOrders.length === 1 ? "artisan" : "artisans"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.displayStatus} />
          <Badge tone={order.paymentStatus === "paid" ? "forest" : "amber"}>
            {PAYMENT_METHOD_LABELS[order.paymentMethod]}
            {order.paymentMethod === "demo_upi" ? " (demo)" : ""} ·{" "}
            {order.paymentStatus === "paid" ? "Paid" : "Payment due on delivery"}
          </Badge>
        </div>
      </div>

      {order.paymentMethod === "demo_upi" ? (
        <p className="mt-4 rounded-2xl border border-mustard/50 bg-mustard-soft px-4 py-3 text-sm text-ink">
          This order used <strong>Demo UPI</strong> — a simulated payment for this college project. No real money
          was charged.
        </p>
      ) : null}

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          {order.subOrders.map((subOrder) => (
            <section key={subOrder.id} className="card overflow-hidden" aria-label={`Sub-order from ${subOrder.shopName}`}>
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-parchment/50 px-5 py-4">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Sub-order from</p>
                  <Link
                    href={`/artisans/${subOrder.shopSlug}`}
                    className="font-display text-lg leading-tight font-semibold text-ink transition-colors duration-150 hover:text-terracotta"
                  >
                    {subOrder.shopName}
                  </Link>
                </div>
                <SubOrderStatusBadge status={subOrder.status} />
              </header>

              <ul className="divide-y divide-line/80">
                {subOrder.items.map((item) => (
                  <li key={item.id} className="p-4 sm:p-5">
                    <div className="flex gap-4">
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="block h-28 w-[5.5rem] shrink-0 overflow-hidden rounded-2xl bg-sand focus-visible:outline-offset-4"
                        aria-label={`View ${item.titleSnapshot}`}
                      >
                        <Photo
                          src={item.imageSnapshot}
                          alt=""
                          width={220}
                          height={280}
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <h2 className="font-display text-base leading-snug font-semibold text-ink sm:text-lg">
                            <Link
                              href={`/products/${item.productSlug}`}
                              className="transition-colors duration-150 hover:text-terracotta"
                            >
                              {item.titleSnapshot}
                            </Link>
                          </h2>
                          <p className="shrink-0 text-sm font-bold text-ink tabular-nums sm:text-base">
                            {formatINR(item.lineTotalPaise)}
                          </p>
                        </div>
                        <p className="mt-1 text-sm text-muted tabular-nums">
                          Qty {item.quantity} × {formatINR(item.unitPricePaise)}
                        </p>

                        {subOrder.status === "delivered" ? (
                          item.review ? (
                            <div className="mt-3 rounded-2xl border border-line bg-parchment/50 p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-dark">
                                  <CircleCheck size={15} aria-hidden="true" />
                                  Your review
                                </p>
                                <span className="inline-flex items-center gap-1.5">
                                  <RatingStars rating={item.review.rating} size={14} label={`You rated ${item.review.rating} out of 5`} />
                                  <span className="text-xs text-muted tabular-nums">{item.review.rating}/5</span>
                                </span>
                              </div>
                              <p className="mt-2 text-sm leading-relaxed break-words text-ink-soft">
                                {item.review.body}
                              </p>
                              <p className="mt-2 text-xs text-muted">Posted on {formatDate(item.review.createdAt)}</p>
                            </div>
                          ) : (
                            <ReviewForm orderItemId={item.id} productTitle={item.titleSnapshot} />
                          )
                        ) : subOrder.status === "cancelled" ? (
                          <p className="mt-3 text-sm text-muted">
                            This artisan cancelled this sub-order. Any payment for it is not collected.
                          </p>
                        ) : (
                          <p className="mt-3 text-sm text-muted">
                            You can review this piece once the artisan marks it as delivered.
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>

              <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-line px-5 py-3.5 text-sm">
                <span className="text-muted">
                  Items {formatINR(subOrder.subtotalPaise)} · Shipping{" "}
                  {subOrder.shippingFeePaise === 0 ? "Free" : formatINR(subOrder.shippingFeePaise)}
                </span>
                <span className="font-semibold text-ink tabular-nums">
                  Sub-order total {formatINR(subOrder.subtotalPaise + subOrder.shippingFeePaise)}
                </span>
              </footer>
            </section>
          ))}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24">
          <section className="card p-5" aria-labelledby="order-address-heading">
            <h2 id="order-address-heading" className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <MapPin size={17} aria-hidden="true" className="text-terracotta" />
              Delivery Address
            </h2>
            <address className="mt-3 text-sm leading-relaxed text-ink-soft not-italic">
              <span className="block font-semibold text-ink">{address.fullName}</span>
              <span className="block">
                {address.line1}
                {address.line2 ? `, ${address.line2}` : ""}
              </span>
              <span className="block">
                {address.city}, {address.state} — {address.pincode}
              </span>
              <span className="mt-1 block text-muted tabular-nums">Phone: {address.phone}</span>
            </address>
          </section>

          <section className="card p-5" aria-labelledby="order-payment-heading">
            <h2 id="order-payment-heading" className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <Receipt size={17} aria-hidden="true" className="text-terracotta" />
              Payment Summary
            </h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-soft">Items subtotal</dt>
                <dd className="font-semibold text-ink tabular-nums">{formatINR(order.subtotalPaise)}</dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-ink-soft">
                  Shipping <span className="text-muted">({order.subOrders.length} {order.subOrders.length === 1 ? "artisan" : "artisans"})</span>
                </dt>
                <dd className="font-semibold text-ink tabular-nums">
                  {order.shippingTotalPaise === 0 ? "Free" : formatINR(order.shippingTotalPaise)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-line pt-3">
                <dt className="font-display text-lg font-semibold text-ink">Order Total</dt>
                <dd className="font-display text-2xl font-semibold text-ink tabular-nums">
                  {formatINR(order.totalPaise)}
                </dd>
              </div>
            </dl>
            <p className="mt-4 flex items-start gap-2 rounded-2xl bg-parchment/70 px-3.5 py-3 text-xs leading-relaxed text-ink-soft">
              <Truck size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-forest" />
              <span>
                Payment method: <strong className="text-ink">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</strong>
                {order.paymentMethod === "cod"
                  ? order.paymentStatus === "paid"
                    ? " — collected on delivery."
                    : " — pay the delivery partner in cash or UPI when your order arrives."
                  : " (demo) — simulated as paid instantly; no real money moved."}
              </span>
            </p>
          </section>

          <Link href="/account/orders" className="btn btn-soft w-full">
            Back to My Orders
          </Link>
        </aside>
      </div>
    </div>
  );
}
