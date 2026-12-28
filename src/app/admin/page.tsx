import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CircleAlert,
  ClipboardList,
  IndianRupee,
  Package,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tags,
  Truck,
  Users,
} from "lucide-react";
import { OrderStatusBadge } from "@/components/badges";
import { EmptyState } from "@/components/empty-state";
import { getAdminStats } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import {
  COMMISSION_RATE,
  FLAT_SHIPPING_PAISE,
  FREE_SHIPPING_THRESHOLD_PAISE,
} from "@/lib/constants";
import { formatDate, formatINR } from "@/lib/format";
import { listAllOrders } from "@/lib/orders";

export const metadata: Metadata = { title: "Admin Overview" };

const PLATFORM_RULES = [
  `Commission: flat ${Math.round(COMMISSION_RATE * 100)}% of each sub-order’s item subtotal, snapshotted when the order is placed.`,
  `Shipping: ${formatINR(FLAT_SHIPPING_PAISE)} per artisan, free from ${formatINR(FREE_SHIPPING_THRESHOLD_PAISE)}. Shown separately from artisan earnings.`,
  "Payments: Cash on Delivery and clearly labelled Demo UPI. No real payment is processed.",
  "Storefront: only approved products from verified artisans are visible to buyers.",
  "Reviews: allowed only for delivered order items, one review per item.",
];

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();
  const stats = getAdminStats();
  const recentOrders = listAllOrders().slice(0, 6);
  const firstName = admin.name.split(" ")[0];

  const statCards = [
    {
      label: "Gross Merchandise Value",
      value: formatINR(stats.gmvPaise),
      sub: "Items + shipping on non-cancelled sub-orders",
      icon: IndianRupee,
      iconClass: "bg-forest-soft text-forest",
    },
    {
      label: "Platform Commission",
      value: formatINR(stats.commissionPaise),
      sub: "10% of item subtotals",
      icon: BadgeCheck,
      iconClass: "bg-terracotta-soft text-terracotta-dark",
    },
    {
      label: "Orders Placed",
      value: String(stats.orderCount),
      sub: `${stats.buyerCount} registered ${stats.buyerCount === 1 ? "buyer" : "buyers"}`,
      icon: ClipboardList,
      iconClass: "bg-mustard-soft text-[#7a5310]",
    },
    {
      label: "Verified Artisans",
      value: String(stats.approvedSellerCount),
      sub: `${stats.pendingSellerCount} pending ${stats.pendingSellerCount === 1 ? "application" : "applications"}`,
      icon: Store,
      iconClass: "bg-parchment text-ink",
    },
    {
      label: "Listed Products",
      value: String(stats.productCount),
      sub: `${stats.pendingProductCount} awaiting review`,
      icon: Package,
      iconClass: "bg-forest-soft text-forest",
    },
  ];

  const queues = [
    {
      href: "/admin/sellers",
      label: "Artisan applications",
      count: stats.pendingSellerCount,
      description: "Review stories and verify new shops before they go live.",
      icon: Store,
    },
    {
      href: "/admin/products",
      label: "Product moderation",
      count: stats.pendingProductCount,
      description: "Approve, reject or archive submitted products.",
      icon: Package,
    },
  ];

  return (
    <div className="wrap py-10 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Admin Console</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">
            Namaste, {firstName}
          </h1>
          <p className="mt-2 max-w-2xl text-ink-soft">
            A live snapshot of GramKala — verification queues, catalog moderation, orders and platform commission.
          </p>
        </div>
        <Link href="/" className="btn btn-soft btn-sm">
          View Storefront
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>

      <dl className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {statCards.map((card) => (
          <div key={card.label} className="card p-5">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-xs font-bold tracking-[0.1em] text-muted uppercase">{card.label}</dt>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${card.iconClass}`}>
                <card.icon size={19} aria-hidden="true" />
              </span>
            </div>
            <dd className="mt-3 font-display text-2xl font-semibold text-ink tabular-nums xl:text-3xl">
              {card.value}
            </dd>
            <p className="mt-1 text-xs text-muted">{card.sub}</p>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2" aria-labelledby="queues-heading">
            <h2 id="queues-heading" className="sr-only">
              Work queues
            </h2>
            {queues.map((queue) => {
              const hasWork = queue.count > 0;
              const Icon = hasWork ? queue.icon : CircleAlert;
              return (
                <Link
                  key={queue.href}
                  href={queue.href}
                  className={`group card flex flex-col p-5 transition-shadow duration-200 hover:shadow-lift ${
                    hasWork ? "ring-1 ring-mustard/70" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`grid h-11 w-11 place-items-center rounded-2xl ${
                        hasWork ? "bg-mustard-soft text-[#7a5310]" : "bg-forest-soft text-forest"
                      }`}
                    >
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                        hasWork ? "bg-mustard-soft text-[#7a5310]" : "bg-forest-soft text-forest-dark"
                      }`}
                    >
                      {queue.count} pending
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-xl font-semibold text-ink transition-colors duration-150 group-hover:text-terracotta">
                    {queue.label}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{queue.description}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta">
                    {hasWork ? "Review queue" : "All caught up"}
                    <ArrowRight
                      size={15}
                      aria-hidden="true"
                      className="transition-transform duration-150 group-hover:translate-x-0.5"
                    />
                  </span>
                </Link>
              );
            })}
          </section>

          <section className="card overflow-hidden" aria-labelledby="recent-orders-heading">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 id="recent-orders-heading" className="font-display text-xl font-semibold text-ink">
                  Recent Orders
                </h2>
                <p className="text-xs text-muted">Every order across all artisans.</p>
              </div>
              <Link href="/admin/orders" className="btn btn-soft btn-sm">
                All Orders
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </header>

            {recentOrders.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={ShoppingBag}
                  title="No orders yet"
                  description="Orders placed by buyers will show up here with their artisan sub-orders and commission breakdown."
                />
              </div>
            ) : (
              <ul className="divide-y divide-line/80">
                {recentOrders.map((order) => (
                  <li key={order.id}>
                    <Link
                      href={`/admin/orders#order-${order.id}`}
                      className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 transition-colors duration-150 hover:bg-parchment/40"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink">{order.orderNumber}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {order.buyerName} · {formatDate(order.createdAt)} · {order.subOrders.length}{" "}
                          {order.subOrders.length === 1 ? "artisan" : "artisans"}
                        </p>
                      </div>
                      <OrderStatusBadge status={order.displayStatus} />
                      <p className="w-24 text-right text-sm font-bold text-ink tabular-nums">
                        {formatINR(order.totalPaise)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-3xl border border-line bg-parchment/70 p-5" aria-labelledby="rules-heading">
            <h2 id="rules-heading" className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <ShieldCheck size={18} aria-hidden="true" className="text-forest" />
              Platform Rules
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-ink-soft">
              {PLATFORM_RULES.map((rule) => (
                <li key={rule} className="flex items-start gap-2">
                  <span aria-hidden="true" className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-terracotta" />
                  {rule}
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5" aria-labelledby="shortcuts-heading">
            <h2 id="shortcuts-heading" className="font-display text-lg font-semibold text-ink">
              Manage
            </h2>
            <div className="mt-3.5 flex flex-col gap-2.5">
              <Link href="/admin/sellers" className="btn btn-soft w-full justify-between">
                Verify Artisans
                <Store size={16} aria-hidden="true" />
              </Link>
              <Link href="/admin/products" className="btn btn-soft w-full justify-between">
                Moderate Products
                <Package size={16} aria-hidden="true" />
              </Link>
              <Link href="/admin/orders" className="btn btn-soft w-full justify-between">
                View All Orders
                <Truck size={16} aria-hidden="true" />
              </Link>
              <Link href="/admin/categories" className="btn btn-soft w-full justify-between">
                Manage Categories
                <Tags size={16} aria-hidden="true" />
              </Link>
              <Link href="/artisans" className="btn btn-soft w-full justify-between">
                Public Artisan Directory
                <Users size={16} aria-hidden="true" />
              </Link>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
