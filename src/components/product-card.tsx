import Link from "next/link";
import { LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { formatINR, percentOff } from "@/lib/format";
import type { ProductCardData } from "@/lib/types";
import { Badge } from "./badges";
import { Photo } from "./media";
import { RatingStars } from "./rating-stars";

interface ProductCardProps {
  product: ProductCardData;
  /** Set for the first row of products on a page so above-the-fold images load eagerly. */
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const off = percentOff(product.pricePaise, product.mrpPaise);
  const soldOut = product.stock <= 0;
  const lowStock = !soldOut && product.stock <= LOW_STOCK_THRESHOLD;
  const hasRating = product.ratingAvg !== null && product.ratingCount > 0;

  return (
    <article className="group relative flex h-full flex-col">
      <Link
        href={`/products/${product.slug}`}
        aria-label={`${product.title} by ${product.shopName} — ${formatINR(product.pricePaise)}`}
        className="flex h-full flex-col rounded-[1.75rem] focus-visible:outline-offset-4"
      >
        <div className="relative aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-sand">
          <Photo
            src={product.imageUrl}
            alt=""
            width={800}
            height={1000}
            priority={priority}
            className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
              soldOut ? "opacity-70" : ""
            }`}
          />
          <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            {off ? (
              <Badge tone="ink" className="shadow-card">
                {off}% off
              </Badge>
            ) : (
              <span />
            )}
            {soldOut ? (
              <Badge tone="neutral">Sold out</Badge>
            ) : lowStock ? (
              <Badge tone="amber">Only {product.stock} left</Badge>
            ) : null}
          </div>
        </div>

        <div className="flex flex-1 flex-col px-1 pt-4">
          <p className="text-xs font-semibold tracking-wide text-muted">
            <span aria-hidden="true">{product.categoryEmoji}</span> {product.categoryName}
          </p>
          <h3 className="mt-1.5 line-clamp-2 font-display text-lg leading-snug font-semibold text-ink transition-colors duration-150 group-hover:text-terracotta">
            {product.title}
          </h3>
          <p className="mt-1 line-clamp-1 text-sm text-muted">
            by {product.shopName} · {product.sellerState}
          </p>

          <div className="mt-2 flex min-h-5 items-center gap-1.5 text-sm">
            {hasRating && product.ratingAvg !== null ? (
              <>
                <RatingStars rating={product.ratingAvg} size={13} />
                <span className="font-semibold text-ink tabular-nums">{product.ratingAvg.toFixed(1)}</span>
                <span className="text-muted tabular-nums">({product.ratingCount})</span>
              </>
            ) : (
              <span className="text-xs font-medium text-muted">New arrival</span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-base font-bold text-ink tabular-nums">{formatINR(product.pricePaise)}</span>
            {product.mrpPaise && product.mrpPaise > product.pricePaise ? (
              <span className="text-sm text-muted line-through tabular-nums">
                <span className="sr-only">Original price </span>
                {formatINR(product.mrpPaise)}
              </span>
            ) : null}
          </div>
        </div>
      </Link>
    </article>
  );
}
