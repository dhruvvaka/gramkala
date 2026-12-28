import type { Metadata } from "next";
import Link from "next/link";
import { Banknote, CreditCard, MapPin, Receipt, ShoppingBag } from "lucide-react";
import { Badge, OrderStatusBadge, SubOrderStatusBadge } from "@/components/badges";
import { EmptyState } from "@/components/empty-state";
import { Photo } from "@/components/media";
import { listAllOrders } from "@/lib/orders";
import { requireAdmin } from "@/lib/auth";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatDateTime, formatINR } from "@/lib/format";

export const metadata: Metadata = { title: "All Orders" };

export default async function AdminOrdersPage() {
  await requireAdmin();
  const orders = listAllOrders();

  return (
    <div className="wrap py-10 lg:py-14">
      <p className="eyebrow">Admin Console</p>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">All Orders</h1>
      <p className="mt-2 max-w-2xl text-ink-soft">
        Every order is one buyer checkout split into one sub-order per artisan. Commission and shipping are shown
        exactly as they were snapshotted when the order was placed.
      </p>

      {orders.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={ShoppingBag}
            title="No orders placed yet"
            description="When buyers check out, their orders and artisan sub-orders will appear here with the full commission breakdown."
          />
        </div>
      ) : (
        <div className="mt-8 space-y-7">
          {orders.map((order) => {
            const { address } = order;
            return (
              <article key={order.id} id={`order-${order.id}`} className="card scroll-mt-32 overflow-hidden">
                <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-b border-line bg-parchment/50 px-5 py-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-xl leading-tight font-semibold text-ink">
                        {order.orderNumber}
                      </h2>
                      <OrderStatusBadge status={order.displayStatus} />
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      Placed {formatDateTime(order.createdAt)} · by{" "}
                      <span className="font-semibold text-ink-soft">{order.buyerName}</span> ·{" "}
                      <span translate="no">{order.buyerEmail}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={order.paymentStatus === "paid" ? "forest" : "amber"}>
                      {order.paymentMethod === "cod" ? (
                        <Banknote size={13} aria-hidden="true" />
                      ) : (
                        <CreditCard size={13} aria-hidden="true" />
                      )}
                      {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                      {order.paymentMethod === "demo_upi" ? " (demo)" : ""} ·{" "}
                      {order.paymentStatus === "paid" ? "Paid" : "Due on delivery"}
                    </Badge>
                    <p className="font-display text-2xl font-semibold text-ink tabular-nums">
                      {formatINR(order.totalPaise)}
                    </p>
                  </div>
                </header>

                <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,1fr)_280px]">
                  <div className="space-y-5">
                    {order.subOrders.map((subOrder) => (
                      <section
                        key={subOrder.id}
                        className="rounded-3xl border border-line bg-white/70"
                        aria-label={`Sub-order for ${subOrder.shopName}`}
                      >
                        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line/80 px-4 py-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/artisans/${subOrder.shopSlug}`}
                              className="font-display text-base font-semibold text-ink transition-colors duration-150 hover:text-terracotta"
                            >
                              {subOrder.shopName}
                            </Link>
                            <span className="text-xs text-muted">· {subOrder.craftType}</span>
                            <SubOrderStatusBadge status={subOrder.status} />
                          </div>
                          <span className="text-xs font-semibold text-muted tabular-nums">
                            Sub-order #{subOrder.id}
                          </span>
                        </header>

                        <ul className="divide-y divide-line/70">
                          {subOrder.items.map((item) => (
                            <li key={item.id} className="flex items-center gap-3 px-4 py-3">
                              <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-sand">
                                <Photo
                                  src={item.imageSnapshot}
                                  alt=""
                                  width={80}
                                  height={96}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-ink">{item.titleSnapshot}</p>
                                <p className="text-xs text-muted tabular-nums">
                                  Qty {item.quantity} × {formatINR(item.unitPricePaise)}
                                </p>
                              </div>
                              <p className="shrink-0 text-sm font-semibold text-ink tabular-nums">
                                {formatINR(item.lineTotalPaise)}
                              </p>
                            </li>
                          ))}
                        </ul>

                        <dl className="grid gap-x-6 gap-y-2 border-t border-line/80 px-4 py-3.5 text-sm sm:grid-cols-2">
                          <div className="flex items-center justify-between gap-4">
                            <dt className="text-muted">Item subtotal</dt>
                            <dd className="font-semibold text-ink tabular-nums">
                              {formatINR(subOrder.subtotalPaise)}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <dt className="text-muted">Shipping to buyer</dt>
                            <dd className="font-semibold text-ink tabular-nums">
                              {subOrder.shippingFeePaise === 0 ? "Free" : formatINR(subOrder.shippingFeePaise)}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <dt className="text-muted">Platform commission (10%)</dt>
                            <dd className="font-semibold text-terracotta-dark tabular-nums">
                              {formatINR(subOrder.commissionPaise)}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <dt className="text-muted">Artisan earning</dt>
                            <dd
                              className={`font-semibold tabular-nums ${
                                subOrder.status === "cancelled" ? "text-muted line-through" : "text-forest-dark"
                              }`}
                            >
                              {formatINR(subOrder.sellerEarningPaise)}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between gap-4 border-t border-line/80 pt-2 sm:col-span-2">
                            <dt className="font-semibold text-ink">
                              Sub-order total{" "}
                              <span className="font-normal text-muted">
                                (items + shipping{subOrder.status === "cancelled" ? ", cancelled" : ""})
                              </span>
                            </dt>
                            <dd className="font-bold text-ink tabular-nums">
                              {formatINR(subOrder.subtotalPaise + subOrder.shippingFeePaise)}
                            </dd>
                          </div>
                        </dl>
                      </section>
                    ))}
                  </div>

                  <aside className="space-y-4">
                    <div className="rounded-3xl bg-parchment/70 p-4">
                      <h3 className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-muted uppercase">
                        <MapPin size={13} aria-hidden="true" />
                        Shipping Address
                      </h3>
                      <address className="mt-2.5 text-sm leading-relaxed text-ink-soft not-italic">
                        <span className="block font-semibold text-ink">{address.fullName}</span>
                        <span className="block break-words">
                          {address.line1}
                          {address.line2 ? `, ${address.line2}` : ""}
                        </span>
                        <span className="block">
                          {address.city}, {address.state} — {address.pincode}
                        </span>
                        <span className="mt-1 block font-medium text-ink tabular-nums">Phone: {address.phone}</span>
                      </address>
                    </div>

                    <div className="rounded-3xl bg-parchment/70 p-4">
                      <h3 className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-muted uppercase">
                        <Receipt size={13} aria-hidden="true" />
                        Order Summary
                      </h3>
                      <dl className="mt-2.5 space-y-2 text-sm">
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-muted">Items subtotal</dt>
                          <dd className="font-semibold text-ink tabular-nums">
                            {formatINR(order.subtotalPaise)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-muted">Shipping</dt>
                          <dd className="font-semibold text-ink tabular-nums">
                            {order.shippingTotalPaise === 0 ? "Free" : formatINR(order.shippingTotalPaise)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 border-t border-line pt-2">
                          <dt className="font-semibold text-ink">Order total</dt>
                          <dd className="font-bold text-ink tabular-nums">{formatINR(order.totalPaise)}</dd>
                        </div>
                      </dl>
                    </div>
                  </aside>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
