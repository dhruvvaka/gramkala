import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CircleCheck,
  ClipboardList,
  CreditCard,
  MapPin,
  Package,
  Truck,
  UserRound,
} from "lucide-react";
import { Alert } from "@/components/alert";
import { ApprovalGate } from "@/components/approval-gate";
import { Badge, SubOrderStatusBadge } from "@/components/badges";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { EmptyState } from "@/components/empty-state";
import { Photo } from "@/components/media";
import { SubmitButton } from "@/components/submit-button";
import { updateOrderStatusAction } from "@/lib/actions/seller-actions";
import { requireSeller } from "@/lib/auth";
import {
  NEXT_STATUS_ACTION_LABEL,
  NEXT_SUB_ORDER_STATUS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/constants";
import { formatDate, formatDateTime, formatINR } from "@/lib/format";
import { listSellerSubOrders } from "@/lib/orders";

export const metadata: Metadata = { title: "Orders" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const STEP_ORDER = ["pending", "accepted", "packed", "shipped", "delivered"] as const;

const STEP_LABELS: Record<(typeof STEP_ORDER)[number], string> = {
  pending: "Placed",
  accepted: "Accepted",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
};

function statusStepIndex(status: string): number {
  return STEP_ORDER.indexOf(status as (typeof STEP_ORDER)[number]);
}

export default async function SellerOrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireSeller();
  const seller = user.seller;
  if (seller.verificationStatus !== "approved") {
    return <ApprovalGate seller={seller} feature="Orders" />;
  }

  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : "";
  const error = typeof params.error === "string" ? params.error : "";
  const orders = listSellerSubOrders(seller.id);

  const openCount = orders.filter((order) => !["delivered", "cancelled"].includes(order.status)).length;

  return (
    <div className="wrap py-10 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Artisan Studio</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">Orders</h1>
          <p className="mt-2 max-w-2xl text-ink-soft">
            Only sub-orders addressed to <span className="font-semibold text-ink">{seller.shopName}</span> appear
            here. You currently have <span className="font-semibold text-ink tabular-nums">{openCount}</span> open{" "}
            {openCount === 1 ? "sub-order" : "sub-orders"}.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {notice ? <Alert tone="success">{notice}</Alert> : null}
        {error ? <Alert tone="error">{error}</Alert> : null}
      </div>

      {orders.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={ClipboardList}
            title="No orders yet"
            description="When a buyer orders one of your pieces, their sub-order lands here with everything you need to pack and ship it."
            action={
              <Link href="/seller/products" className="btn btn-primary">
                Manage My Products
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-7 space-y-6">
          {orders.map((order) => {
            const nextStatus = NEXT_SUB_ORDER_STATUS[order.status];
            const nextLabel = NEXT_STATUS_ACTION_LABEL[order.status];
            const canCancel = ["pending", "accepted", "packed"].includes(order.status);
            const activeStep = statusStepIndex(order.status);
            const isClosed = order.status === "delivered" || order.status === "cancelled";
            const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
            const { address } = order;

            return (
              <article
                key={order.subOrderId}
                id={`sub-${order.subOrderId}`}
                className="card scroll-mt-32 overflow-hidden"
              >
                <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-b border-line bg-parchment/50 px-5 py-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-xl leading-tight font-semibold text-ink">
                        {order.orderNumber}
                      </h2>
                      <SubOrderStatusBadge status={order.status} />
                    </div>
                    <p className="mt-1 text-xs text-muted">
                      Placed {formatDateTime(order.orderDate)} · {itemCount} {itemCount === 1 ? "piece" : "pieces"}
                    </p>
                  </div>
                  <Badge tone={order.paymentStatus === "paid" ? "forest" : "amber"}>
                    {order.paymentMethod === "cod" ? (
                      <Banknote size={13} aria-hidden="true" />
                    ) : (
                      <CreditCard size={13} aria-hidden="true" />
                    )}
                    {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                    {order.paymentMethod === "demo_upi" ? " (demo)" : ""} ·{" "}
                    {order.paymentStatus === "paid" ? "Paid" : "Collect on delivery"}
                  </Badge>
                </header>

                {order.status !== "cancelled" ? (
                  <div className="border-b border-line px-5 py-4">
                    <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs font-semibold">
                      {STEP_ORDER.map((step, index) => {
                        const done = index <= activeStep;
                        const shortLabel = STEP_LABELS[step];
                        return (
                          <li key={step} className="flex items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${
                                done ? "bg-forest text-cream" : "bg-white text-muted ring-1 ring-line"
                              }`}
                            >
                              {done ? <CircleCheck size={12} aria-hidden="true" /> : null}
                              {shortLabel}
                            </span>
                            {index < STEP_ORDER.length - 1 ? (
                              <span
                                aria-hidden="true"
                                className={`h-px w-3 sm:w-5 ${index < activeStep ? "bg-forest" : "bg-line"}`}
                              />
                            ) : null}
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ) : null}

                <div className="grid gap-0 lg:grid-cols-[minmax(0,1fr)_330px]">
                  <div className="p-5">
                    <h3 className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">
                      Pack These Pieces
                    </h3>
                    <ul className="mt-3 space-y-3">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex items-center gap-3.5">
                          <div className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-sand">
                            <Photo
                              src={item.imageUrl}
                              alt=""
                              width={112}
                              height={128}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold break-words text-ink">{item.title}</p>
                            <p className="mt-0.5 text-xs text-muted tabular-nums">
                              Qty {item.quantity} × {formatINR(item.unitPricePaise)}
                            </p>
                          </div>
                          <p className="shrink-0 text-sm font-bold text-ink tabular-nums">
                            {formatINR(item.lineTotalPaise)}
                          </p>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-5 border-t border-line pt-4">
                      <h3 className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">
                        Your Earnings for This Sub-order
                      </h3>
                      <dl className="mt-3 max-w-md space-y-2 text-sm">
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-ink-soft">Item subtotal</dt>
                          <dd className="font-semibold text-ink tabular-nums">
                            {formatINR(order.subtotalPaise)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <dt className="text-ink-soft">Platform commission (10%)</dt>
                          <dd className="font-semibold text-red-800 tabular-nums">
                            − {formatINR(order.commissionPaise)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 border-t border-line pt-2.5">
                          <dt className="font-display text-base font-semibold text-ink">
                            Your earning{order.status === "cancelled" ? " (cancelled)" : ""}
                          </dt>
                          <dd className="font-display text-xl font-semibold text-forest tabular-nums">
                            {formatINR(order.status === "cancelled" ? 0 : order.sellerEarningPaise)}
                          </dd>
                        </div>
                      </dl>
                      <p className="mt-2.5 max-w-md text-xs leading-relaxed text-muted">
                        Shipping of {order.shippingFeePaise === 0 ? "₹0 (free)" : formatINR(order.shippingFeePaise)}{" "}
                        is collected from the buyer and shown separately — it is never deducted from your item
                        earnings. Commission and shipping are locked in at order time.
                      </p>
                    </div>
                  </div>

                  <aside className="border-t border-line bg-white/60 p-5 lg:border-t-0 lg:border-l">
                    <h3 className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-muted uppercase">
                      <MapPin size={13} aria-hidden="true" />
                      Deliver To
                    </h3>
                    <address className="mt-3 text-sm leading-relaxed text-ink-soft not-italic">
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

                    <div className="mt-4 flex items-start gap-2 border-t border-line pt-3.5 text-sm">
                      <UserRound size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-muted" />
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">{order.buyerName}</p>
                        <p className="text-xs break-all text-muted" translate="no">
                          {order.buyerEmail}
                        </p>
                      </div>
                    </div>

                    <div className="mt-5 space-y-2.5 border-t border-line pt-4">
                      {!isClosed && nextStatus && nextLabel ? (
                        <form action={updateOrderStatusAction}>
                          <input type="hidden" name="subOrderId" value={order.subOrderId} />
                          <input type="hidden" name="action" value="advance" />
                          <SubmitButton className="btn btn-primary w-full" pendingLabel="Updating…">
                            {order.status === "pending" ? (
                              <Package size={16} aria-hidden="true" />
                            ) : order.status === "packed" ? (
                              <Truck size={16} aria-hidden="true" />
                            ) : (
                              <ArrowRight size={16} aria-hidden="true" />
                            )}
                            {nextLabel}
                          </SubmitButton>
                        </form>
                      ) : null}

                      {canCancel ? (
                        <form action={updateOrderStatusAction}>
                          <input type="hidden" name="subOrderId" value={order.subOrderId} />
                          <input type="hidden" name="action" value="cancel" />
                          <ConfirmSubmit
                            label="Cancel Sub-order"
                            confirmLabel="Yes, cancel it"
                            cancelLabel="Keep it"
                            pendingLabel="Cancelling…"
                            className="btn btn-ghost btn-sm w-full text-red-800 hover:bg-red-50"
                            confirmClassName="btn btn-danger btn-sm w-full"
                          />
                        </form>
                      ) : null}

                      {order.status === "delivered" ? (
                        <p className="flex items-start gap-2 rounded-2xl bg-forest-soft px-3.5 py-3 text-xs leading-relaxed text-forest-dark">
                          <CircleCheck size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
                          Delivered. The buyer can now leave a review for these pieces.
                        </p>
                      ) : null}
                      {order.status === "cancelled" ? (
                        <p className="rounded-2xl bg-sand px-3.5 py-3 text-xs leading-relaxed text-ink-soft">
                          This sub-order was cancelled and its stock was restored. The buyer’s other sub-orders are
                          not affected.
                        </p>
                      ) : null}
                      <p className="text-center text-[11px] text-muted">Last updated {formatDate(order.updatedAt)}</p>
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
