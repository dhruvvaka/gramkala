import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Package } from "lucide-react";
import { Badge, OrderStatusBadge } from "@/components/badges";
import { EmptyState } from "@/components/empty-state";
import { Photo } from "@/components/media";
import { requireBuyer } from "@/lib/auth";
import { PAYMENT_METHOD_LABELS } from "@/lib/constants";
import { formatDate, formatINR } from "@/lib/format";
import { listOrdersForBuyer } from "@/lib/orders";

export const metadata: Metadata = { title: "My Orders" };

export default async function OrdersPage() {
  const user = await requireBuyer("/account/orders");
  const orders = listOrdersForBuyer(user.id);

  return (
    <div className="wrap py-10 lg:py-14">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <Link href="/" className="transition-colors duration-150 hover:text-terracotta">
          Home
        </Link>{" "}
        / <span className="text-ink">My Orders</span>
      </nav>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Your account</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink sm:text-5xl">
            My Orders
          </h1>
          <p className="mt-2 text-ink-soft">
            Track every sub-order and review the handmade pieces that have reached you.
          </p>
        </div>
        <Link href="/products" className="btn btn-soft btn-sm">
          Continue Shopping
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={Package}
            title="No orders yet"
            description="When you place your first order, it will appear here — split neatly by artisan so you can follow each piece home."
            action={
              <Link href="/products" className="btn btn-primary">
                Start Shopping
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 space-y-5">
          {orders.map((order) => {
            const itemCount = order.subOrders.reduce(
              (sum, subOrder) => sum + subOrder.items.reduce((inner, item) => inner + item.quantity, 0),
              0,
            );
            const thumbnails = order.subOrders.flatMap((subOrder) => subOrder.items).slice(0, 4);

            return (
              <article key={order.id} className="card overflow-hidden">
                <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-line bg-parchment/50 px-5 py-4">
                  <div>
                    <p className="font-display text-lg leading-tight font-semibold text-ink">
                      {order.orderNumber}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">Placed on {formatDate(order.createdAt)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <OrderStatusBadge status={order.displayStatus} />
                    <Badge tone={order.paymentStatus === "paid" ? "forest" : "amber"}>
                      {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                      {order.paymentMethod === "demo_upi" ? " (demo)" : ""} ·{" "}
                      {order.paymentStatus === "paid" ? "Paid" : "Due on delivery"}
                    </Badge>
                  </div>
                </header>

                <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center">
                  <ul className="flex shrink-0 items-center -space-x-2" aria-hidden="true">
                    {thumbnails.map((item, index) => (
                      <li key={item.id} className="relative" style={{ zIndex: thumbnails.length - index }}>
                        <div className="h-16 w-14 overflow-hidden rounded-xl border-2 border-white bg-sand shadow-card">
                          <Photo src={item.imageSnapshot} alt="" width={112} height={128} className="h-full w-full object-cover" />
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">
                      {itemCount} {itemCount === 1 ? "item" : "items"} from{" "}
                      {order.subOrders.length} {order.subOrders.length === 1 ? "artisan" : "artisans"}
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm text-muted">
                      {order.subOrders.map((subOrder) => subOrder.shopName).join(" · ")}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Order total</p>
                      <p className="font-display text-2xl font-semibold text-ink tabular-nums">
                        {formatINR(order.totalPaise)}
                      </p>
                    </div>
                    <Link href={`/account/orders/${order.id}`} className="btn btn-primary btn-sm">
                      View Order
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
