import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CircleCheck,
  ClipboardList,
  Clock,
  IndianRupee,
  Package,
  Plus,
  Store,
  UserRound,
  Wallet,
} from "lucide-react";
import { Alert } from "@/components/alert";
import { Badge, SellerStatusBadge, SubOrderStatusBadge } from "@/components/badges";
import { Photo } from "@/components/media";
import { requireSeller } from "@/lib/auth";
import { formatDate, formatINR } from "@/lib/format";
import { listSellerSubOrders } from "@/lib/orders";
import { getSellerStats } from "@/lib/seller";

export const metadata: Metadata = { title: "Artisan Dashboard" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SellerDashboardPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireSeller();
  const seller = user.seller;
  const params = await searchParams;
  const welcome = params.welcome === "1";
  const firstName = user.name.split(" ")[0];
  const isApproved = seller.verificationStatus === "approved";
  const stats = getSellerStats(seller.id);

  if (!isApproved) {
    const pending = seller.verificationStatus === "pending";
    const location = [seller.village, seller.district, seller.state].filter(Boolean).join(", ");

    return (
      <div className="wrap py-10 lg:py-14">
        <p className="eyebrow">Artisan Studio</p>
        <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">
          Namaste, {firstName}
        </h1>
        <p className="mt-2 text-ink-soft">Here is the status of your artisan shop, {seller.shopName}.</p>

        {welcome ? (
          <div className="mt-6">
            <Alert tone="success">
              Welcome to GramKala! Your artisan application has been submitted — our admin team will review it
              shortly.
            </Alert>
          </div>
        ) : null}

        <section className="card mt-7 p-6 sm:p-8" aria-labelledby="application-status-heading">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <span
              className={`grid h-14 w-14 shrink-0 place-items-center rounded-2xl ${
                pending ? "bg-mustard-soft text-[#7a5310]" : "bg-red-100 text-red-800"
              }`}
            >
              {pending ? <Clock size={26} aria-hidden="true" /> : <CircleCheck size={26} aria-hidden="true" />}
            </span>
            <div className="min-w-0">
              <SellerStatusBadge status={seller.verificationStatus} />
              <h2
                id="application-status-heading"
                className="mt-3 font-display text-2xl font-semibold text-ink sm:text-3xl"
              >
                {pending
                  ? "Your application is with our admin team"
                  : "Your artisan application wasn’t approved"}
              </h2>
              <p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">
                {pending
                  ? `We verify every artisan before their shop goes live, so buyers know they are supporting a real maker. You’ll be able to add products and receive orders as soon as ${seller.shopName} is approved.`
                  : "You can’t list products or receive orders right now. If you think this is a mistake, contact the GramKala admin team and we’ll take another look."}
              </p>
            </div>
          </div>

          <ol className="mt-8 grid gap-3 sm:grid-cols-3">
            <li className="rounded-2xl border border-forest/20 bg-forest-soft/70 p-4">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-forest text-cream">
                <CircleCheck size={16} aria-hidden="true" />
              </span>
              <p className="mt-2.5 font-semibold text-ink">1. Application submitted</p>
              <p className="mt-1 text-sm text-ink-soft">
                {seller.shopName} · {formatDate(seller.createdAt)}
              </p>
            </li>
            <li
              className={`rounded-2xl border p-4 ${
                pending ? "border-mustard/60 bg-mustard-soft/70" : "border-red-800/20 bg-red-50"
              }`}
            >
              <span
                className={`grid h-8 w-8 place-items-center rounded-full ${
                  pending ? "bg-mustard text-ink" : "bg-red-800 text-white"
                }`}
              >
                <Clock size={16} aria-hidden="true" />
              </span>
              <p className="mt-2.5 font-semibold text-ink">2. Admin review</p>
              <p className="mt-1 text-sm text-ink-soft">
                {pending ? "In progress — usually within 1–2 days." : "Not approved this time."}
              </p>
            </li>
            <li className="rounded-2xl border border-line bg-white/70 p-4">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-line text-ink-soft">
                <Store size={16} aria-hidden="true" />
              </span>
              <p className="mt-2.5 font-semibold text-ink">3. Shop goes live</p>
              <p className="mt-1 text-sm text-ink-soft">Add products, receive orders and track earnings.</p>
            </li>
          </ol>

          <dl className="mt-8 grid gap-4 border-t border-line pt-6 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Shop Name</dt>
              <dd className="mt-1 font-semibold text-ink">{seller.shopName}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Craft</dt>
              <dd className="mt-1 font-semibold text-ink">{seller.craftType}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Location</dt>
              <dd className="mt-1 font-semibold text-ink">{location || seller.state}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Contact Email</dt>
              <dd className="mt-1 font-semibold break-all text-ink" translate="no">
                {user.email}
              </dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/" className="btn btn-soft">
              Back to Storefront
            </Link>
          </div>
        </section>
      </div>
    );
  }

  const recentOrders = listSellerSubOrders(seller.id).slice(0, 4);

  const statCards = [
    {
      label: "Net Earnings",
      value: formatINR(stats.netEarningsPaise),
      sub: "After 10% platform commission",
      icon: Wallet,
      iconClass: "bg-forest-soft text-forest",
    },
    {
      label: "Gross Sales",
      value: formatINR(stats.grossSalesPaise),
      sub: "Item sales, excluding cancelled",
      icon: IndianRupee,
      iconClass: "bg-terracotta-soft text-terracotta-dark",
    },
    {
      label: "Open Orders",
      value: String(stats.pendingCount),
      sub: `${stats.ordersCount} sub-order${stats.ordersCount === 1 ? "" : "s"} in total`,
      icon: ClipboardList,
      iconClass: "bg-mustard-soft text-[#7a5310]",
    },
    {
      label: "Live Products",
      value: String(stats.liveProductCount),
      sub: `${stats.productCount} listed in your shop`,
      icon: Package,
      iconClass: "bg-parchment text-ink",
    },
  ];

  return (
    <div className="wrap py-10 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Artisan Studio</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">
            Namaste, {firstName}
          </h1>
          <p className="mt-2 text-ink-soft">
            Here’s how <span className="font-semibold text-ink">{seller.shopName}</span> is doing today.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link href="/seller/products/new" className="btn btn-primary">
            <Plus size={16} aria-hidden="true" />
            Add Product
          </Link>
          <Link href={`/artisans/${seller.slug}`} className="btn btn-soft">
            <Store size={16} aria-hidden="true" />
            View Public Shop
          </Link>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-2 text-sm text-forest-dark">
        <Badge tone="forest">
          <BadgeCheck size={13} aria-hidden="true" />
          Verified artisan
        </Badge>
        <span className="text-muted">
          {[seller.village, seller.state].filter(Boolean).join(", ")} · verified{" "}
          {seller.verifiedAt ? formatDate(seller.verifiedAt) : "recently"}
        </span>
      </div>

      <dl className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <div key={card.label} className="card p-5">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-xs font-bold tracking-[0.1em] text-muted uppercase">{card.label}</dt>
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-2xl ${card.iconClass}`}>
                <card.icon size={19} aria-hidden="true" />
              </span>
            </div>
            <dd className="mt-3 font-display text-3xl font-semibold text-ink tabular-nums">{card.value}</dd>
            <p className="mt-1 text-xs text-muted">{card.sub}</p>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="card overflow-hidden" aria-labelledby="recent-orders-heading">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <h2 id="recent-orders-heading" className="font-display text-xl font-semibold text-ink">
                Recent Orders
              </h2>
              <p className="text-xs text-muted">Only sub-orders addressed to your shop are shown.</p>
            </div>
            <Link href="/seller/orders" className="btn btn-soft btn-sm">
              All Orders
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </header>

          {recentOrders.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-parchment text-forest">
                <ClipboardList size={22} aria-hidden="true" />
              </span>
              <p className="mt-3 font-display text-xl font-semibold text-ink">No orders yet</p>
              <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted">
                When a buyer places an order that includes your products, their sub-order will appear here.
              </p>
              <Link href="/seller/products/new" className="btn btn-primary btn-sm mt-5">
                List Your First Product
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line/80">
              {recentOrders.map((order) => {
                const firstItem = order.items[0];
                const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
                return (
                  <li key={order.subOrderId}>
                    <Link
                      href={`/seller/orders#sub-${order.subOrderId}`}
                      className="flex flex-wrap items-center gap-4 px-5 py-4 transition-colors duration-150 hover:bg-parchment/40"
                    >
                      <div className="h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-sand">
                        {firstItem ? (
                          <Photo
                            src={firstItem.imageUrl}
                            alt=""
                            width={96}
                            height={112}
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                          {order.orderNumber}
                          <SubOrderStatusBadge status={order.status} />
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {formatDate(order.orderDate)} · {order.buyerName} · {itemCount}{" "}
                          {itemCount === 1 ? "item" : "items"}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[11px] font-bold tracking-[0.1em] text-muted uppercase">You earn</p>
                        <p className="font-semibold text-ink tabular-nums">{formatINR(order.sellerEarningPaise)}</p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="space-y-5">
          <section className="card p-5" aria-labelledby="quick-actions-heading">
            <h2 id="quick-actions-heading" className="font-display text-xl font-semibold text-ink">
              Quick Actions
            </h2>
            <div className="mt-4 flex flex-col gap-2.5">
              <Link href="/seller/products/new" className="btn btn-primary w-full justify-between">
                Add a New Product
                <Plus size={16} aria-hidden="true" />
              </Link>
              <Link href="/seller/products" className="btn btn-soft w-full justify-between">
                Manage Products
                <Package size={16} aria-hidden="true" />
              </Link>
              <Link href="/seller/orders" className="btn btn-soft w-full justify-between">
                Fulfil Orders
                <ClipboardList size={16} aria-hidden="true" />
              </Link>
              <Link href="/seller/shop" className="btn btn-soft w-full justify-between">
                Edit Shop Profile
                <UserRound size={16} aria-hidden="true" />
              </Link>
            </div>
          </section>

          <section className="rounded-3xl border border-line bg-parchment/70 p-5" aria-labelledby="earnings-note-heading">
            <h2 id="earnings-note-heading" className="font-display text-lg font-semibold text-ink">
              How Your Earnings Work
            </h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink-soft">
              <li className="flex items-start gap-2">
                <CircleCheck size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-forest" />
                You keep 90% of every item sold — GramKala charges a flat 10% commission.
              </li>
              <li className="flex items-start gap-2">
                <CircleCheck size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-forest" />
                Commission and shipping are locked in when the order is placed, so later rate changes never
                affect old orders.
              </li>
              <li className="flex items-start gap-2">
                <CircleCheck size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-forest" />
                Cancelled sub-orders are excluded from your earnings and their stock is restored automatically.
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
