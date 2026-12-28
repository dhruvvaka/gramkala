import type { Metadata } from "next";
import Link from "next/link";
import { Archive, Check, ExternalLink, Package, X } from "lucide-react";
import { Alert } from "@/components/alert";
import { ProductStatusBadge } from "@/components/badges";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { EmptyState } from "@/components/empty-state";
import { Photo } from "@/components/media";
import { SubmitButton } from "@/components/submit-button";
import { setProductStatusAction } from "@/lib/actions/admin-actions";
import { listAdminProducts } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatINR } from "@/lib/format";
import type { ProductStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Product Moderation" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
type Filter = ProductStatus | "all";

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Live" },
  { value: "rejected", label: "Rejected" },
];

function parseFilter(value: unknown): Filter {
  return value === "pending" || value === "approved" || value === "rejected" || value === "all" ? value : "all";
}

export default async function AdminProductsPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : "";
  const error = typeof params.error === "string" ? params.error : "";
  const filter = parseFilter(params.status);

  const allProducts = listAdminProducts("all");
  const counts: Record<Filter, number> = {
    all: allProducts.length,
    pending: allProducts.filter((product) => product.status === "pending").length,
    approved: allProducts.filter((product) => product.status === "approved").length,
    rejected: allProducts.filter((product) => product.status === "rejected").length,
    archived: 0,
  };
  const products = filter === "all" ? allProducts : allProducts.filter((product) => product.status === filter);

  return (
    <div className="wrap py-10 lg:py-14">
      <p className="eyebrow">Admin Console</p>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">Product Moderation</h1>
      <p className="mt-2 max-w-2xl text-ink-soft">
        Only approved products from verified artisans appear in the storefront. Rejected products can be edited and
        resubmitted by the artisan.
      </p>

      <div className="mt-6 space-y-3">
        {notice ? <Alert tone="success">{notice}</Alert> : null}
        {error ? <Alert tone="error">{error}</Alert> : null}
      </div>

      <div
        role="navigation"
        aria-label="Filter products by status"
        className="no-scrollbar mt-7 flex gap-2 overflow-x-auto pb-1"
      >
        {FILTERS.map((tab) => {
          const active = filter === tab.value;
          return (
            <Link
              key={tab.value}
              href={tab.value === "all" ? "/admin/products" : `/admin/products?status=${tab.value}`}
              aria-current={active ? "page" : undefined}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors duration-150 ${
                active
                  ? "border-forest bg-forest text-cream"
                  : "border-line bg-white text-ink-soft hover:border-ink/30 hover:text-ink"
              }`}
            >
              {tab.label}
              <span className="text-xs opacity-80 tabular-nums">{counts[tab.value]}</span>
            </Link>
          );
        })}
      </div>

      {products.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={filter === "pending" ? Check : Package}
            title={filter === "pending" ? "Moderation queue is clear" : "No products here"}
            description={
              filter === "pending"
                ? "Every submitted product has been reviewed. New submissions from artisans will land here."
                : "Nothing matches this filter right now. Try another tab to see more products."
            }
          />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {products.map((product) => {
            const returnTo =
              filter === "all" ? "/admin/products" : `/admin/products?status=${filter}`;
            return (
              <article key={product.id} className="card p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="h-36 w-28 shrink-0 overflow-hidden rounded-2xl bg-sand">
                    <Photo
                      src={product.imageUrl}
                      alt=""
                      width={224}
                      height={288}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <ProductStatusBadge status={product.status} />
                      <span className="text-xs text-muted">Submitted {formatDate(product.createdAt)}</span>
                    </div>
                    <h2 className="mt-2 font-display text-xl leading-snug font-semibold break-words text-ink">
                      {product.status === "approved" ? (
                        <Link
                          href={`/products/${product.slug}`}
                          className="transition-colors duration-150 hover:text-terracotta"
                        >
                          {product.title}
                        </Link>
                      ) : (
                        product.title
                      )}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {product.categoryEmoji} {product.categoryName} · by{" "}
                      <Link
                        href={`/artisans/${product.sellerSlug}`}
                        className="font-semibold text-ink-soft underline decoration-line underline-offset-2 hover:text-terracotta"
                      >
                        {product.shopName}
                      </Link>{" "}
                      · {product.sellerState}
                    </p>
                    <p className="mt-3 line-clamp-2 max-w-3xl text-sm leading-relaxed text-ink-soft">
                      {product.description}
                    </p>
                    <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="text-lg font-bold text-ink tabular-nums">
                        {formatINR(product.pricePaise)}
                      </span>
                      {product.mrpPaise && product.mrpPaise > product.pricePaise ? (
                        <span className="text-sm text-muted line-through tabular-nums">
                          MRP {formatINR(product.mrpPaise)}
                        </span>
                      ) : null}
                      <span className="text-sm text-ink-soft tabular-nums">{product.stock} in stock</span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      {product.status !== "approved" ? (
                        <form action={setProductStatusAction}>
                          <input type="hidden" name="productId" value={product.id} />
                          <input type="hidden" name="status" value="approved" />
                          <input type="hidden" name="returnTo" value={returnTo} />
                          <SubmitButton className="btn btn-forest btn-sm" pendingLabel="Approving…">
                            <Check size={15} aria-hidden="true" />
                            Approve &amp; Publish
                          </SubmitButton>
                        </form>
                      ) : null}

                      {product.status === "pending" || product.status === "approved" ? (
                        <form action={setProductStatusAction}>
                          <input type="hidden" name="productId" value={product.id} />
                          <input type="hidden" name="status" value="rejected" />
                          <input type="hidden" name="returnTo" value={returnTo} />
                          <ConfirmSubmit
                            label="Reject"
                            confirmLabel="Yes, reject product"
                            cancelLabel="Keep it"
                            pendingLabel="Rejecting…"
                            icon={<X size={14} aria-hidden="true" />}
                          />
                        </form>
                      ) : null}

                      <form action={setProductStatusAction}>
                        <input type="hidden" name="productId" value={product.id} />
                        <input type="hidden" name="status" value="archived" />
                        <input type="hidden" name="returnTo" value={returnTo} />
                        <ConfirmSubmit
                          label="Archive"
                          confirmLabel="Yes, archive product"
                          cancelLabel="Keep it"
                          pendingLabel="Archiving…"
                          className="btn btn-ghost btn-sm text-red-800 hover:bg-red-50"
                          icon={<Archive size={14} aria-hidden="true" />}
                        />
                      </form>

                      {product.status === "approved" ? (
                        <Link href={`/products/${product.slug}`} className="btn btn-ghost btn-sm">
                          <ExternalLink size={14} aria-hidden="true" />
                          View Live
                        </Link>
                      ) : null}
                    </div>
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
