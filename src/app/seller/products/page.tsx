import type { Metadata } from "next";
import Link from "next/link";
import { Archive, ExternalLink, Package, Pencil, Plus } from "lucide-react";
import { Alert } from "@/components/alert";
import { ApprovalGate } from "@/components/approval-gate";
import { ProductStatusBadge } from "@/components/badges";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { EmptyState } from "@/components/empty-state";
import { Photo } from "@/components/media";
import { archiveProductAction } from "@/lib/actions/seller-actions";
import { requireSeller } from "@/lib/auth";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { formatINR } from "@/lib/format";
import { listSellerProducts } from "@/lib/seller";

export const metadata: Metadata = { title: "My Products" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SellerProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireSeller();
  const seller = user.seller;
  if (seller.verificationStatus !== "approved") {
    return <ApprovalGate seller={seller} feature="Products" />;
  }

  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : "";
  const error = typeof params.error === "string" ? params.error : "";
  const products = listSellerProducts(seller.id);

  const liveCount = products.filter((product) => product.status === "approved").length;
  const inReviewCount = products.filter((product) => product.status === "pending").length;

  return (
    <div className="wrap py-10 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Artisan Studio</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">My Products</h1>
          <p className="mt-2 text-ink-soft">
            <span className="font-semibold text-ink tabular-nums">{liveCount}</span> live ·{" "}
            <span className="font-semibold text-ink tabular-nums">{inReviewCount}</span> awaiting review ·{" "}
            <span className="font-semibold text-ink tabular-nums">{products.length}</span> total
          </p>
        </div>
        <Link href="/seller/products/new" className="btn btn-primary">
          <Plus size={17} aria-hidden="true" />
          Add Product
        </Link>
      </div>

      <div className="mt-6 space-y-3">
        {notice ? <Alert tone="success">{notice}</Alert> : null}
        {error ? <Alert tone="error">{error}</Alert> : null}
      </div>

      {products.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={Package}
            title="Your shelf is empty"
            description="Add your first handmade piece. New listings are reviewed by our admin team before buyers can see them."
            action={
              <Link href="/seller/products/new" className="btn btn-primary">
                <Plus size={16} aria-hidden="true" />
                Add Your First Product
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-7 space-y-4">
          {products.map((product) => {
            const soldOut = product.stock <= 0;
            const lowStock = !soldOut && product.stock <= LOW_STOCK_THRESHOLD;
            return (
              <article key={product.id} className="card p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="h-36 w-28 shrink-0 overflow-hidden rounded-2xl bg-sand sm:h-32 sm:w-26">
                    <Photo
                      src={product.imageUrl}
                      alt=""
                      width={224}
                      height={288}
                      className={`h-full w-full object-cover ${soldOut ? "opacity-70" : ""}`}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <ProductStatusBadge status={product.status} />
                      {soldOut ? (
                        <span className="text-xs font-semibold text-red-800">Sold out</span>
                      ) : lowStock ? (
                        <span className="text-xs font-semibold text-[#7a5310]">Low stock</span>
                      ) : null}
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
                      {product.categoryEmoji} {product.categoryName}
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
                      <span
                        className={`text-sm font-semibold tabular-nums ${
                          soldOut ? "text-red-800" : lowStock ? "text-[#7a5310]" : "text-ink-soft"
                        }`}
                      >
                        {product.stock} in stock
                      </span>
                    </div>

                    {product.status === "pending" ? (
                      <p className="mt-2 text-xs leading-relaxed text-muted">
                        Waiting for admin approval. It isn’t visible to buyers yet.
                      </p>
                    ) : product.status === "rejected" ? (
                      <p className="mt-2 text-xs leading-relaxed text-red-800">
                        Not approved. Edit the listing and save it to send it back for review.
                      </p>
                    ) : null}

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <Link href={`/seller/products/${product.id}/edit`} className="btn btn-soft btn-sm">
                        <Pencil size={14} aria-hidden="true" />
                        Edit
                      </Link>
                      {product.status === "approved" ? (
                        <Link
                          href={`/products/${product.slug}`}
                          className="btn btn-ghost btn-sm"
                          aria-label={`View ${product.title} in the storefront`}
                        >
                          <ExternalLink size={14} aria-hidden="true" />
                          View Live
                        </Link>
                      ) : null}
                      <form action={archiveProductAction}>
                        <input type="hidden" name="productId" value={product.id} />
                        <ConfirmSubmit
                          label="Archive"
                          confirmLabel="Yes, archive it"
                          cancelLabel="Keep it"
                          pendingLabel="Archiving…"
                          className="btn btn-ghost btn-sm text-red-800 hover:bg-red-50"
                          icon={<Archive size={14} aria-hidden="true" />}
                        />
                      </form>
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
