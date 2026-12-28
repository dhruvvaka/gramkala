import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  BadgeCheck,
  ChevronRight,
  MapPin,
  ShieldCheck,
  Sparkles,
  Truck,
} from "lucide-react";
import { AddToCartForm } from "@/components/add-to-cart-form";
import { Alert } from "@/components/alert";
import { Badge } from "@/components/badges";
import { Photo } from "@/components/media";
import { ProductCard } from "@/components/product-card";
import { RatingStars } from "@/components/rating-stars";
import { getCurrentUser } from "@/lib/auth";
import { getProductBySlug, listRelatedProducts } from "@/lib/catalog";
import { COMMISSION_RATE, LOW_STOCK_THRESHOLD } from "@/lib/constants";
import { formatDate, formatINR, initials, maskBuyerName, percentOff } from "@/lib/format";

interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };
  return {
    title: product.title,
    description: product.description.slice(0, 158),
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const related = listRelatedProducts(product, 4);
  const user = await getCurrentUser();
  const off = percentOff(product.pricePaise, product.mrpPaise);
  const soldOut = product.stock <= 0;
  const lowStock = !soldOut && product.stock <= LOW_STOCK_THRESHOLD;
  const hasRating = product.ratingAvg !== null && product.ratingCount > 0;
  const { seller, category, reviews } = product;
  const sellerLocation = [seller.village, seller.district, seller.state].filter(Boolean).join(", ");
  const nextPath = `/products/${product.slug}`;

  return (
    <div className="wrap py-8 lg:py-12">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <li>
            <Link href="/products" className="transition-colors duration-150 hover:text-terracotta">
              Shop
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight size={14} />
          </li>
          <li>
            <Link
              href={`/products?category=${category.slug}`}
              className="transition-colors duration-150 hover:text-terracotta"
            >
              {category.name}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight size={14} />
          </li>
          <li aria-current="page" className="max-w-60 truncate text-ink sm:max-w-md">
            {product.title}
          </li>
        </ol>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start lg:gap-14">
        {/* Gallery */}
        <div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2.25rem] bg-sand shadow-card">
            <Photo
              src={product.imageUrl}
              alt={product.title}
              width={1000}
              height={1250}
              priority
              className={`h-full w-full object-cover ${soldOut ? "opacity-75" : ""}`}
            />
            <div className="pointer-events-none absolute inset-x-4 top-4 flex items-start justify-between gap-2">
              {off ? <Badge tone="ink">{off}% off</Badge> : <span />}
              {soldOut ? (
                <Badge tone="neutral">Sold out</Badge>
              ) : lowStock ? (
                <Badge tone="amber">Only {product.stock} left</Badge>
              ) : null}
            </div>
          </div>
          <ul className="mt-5 grid grid-cols-3 gap-3 text-center text-xs font-semibold text-ink-soft sm:text-sm">
            <li className="rounded-2xl border border-line bg-white px-2 py-3">
              <Sparkles size={17} aria-hidden="true" className="mx-auto mb-1 text-terracotta" />
              Made by hand
            </li>
            <li className="rounded-2xl border border-line bg-white px-2 py-3">
              <ShieldCheck size={17} aria-hidden="true" className="mx-auto mb-1 text-terracotta" />
              Verified artisan
            </li>
            <li className="rounded-2xl border border-line bg-white px-2 py-3">
              <Truck size={17} aria-hidden="true" className="mx-auto mb-1 text-terracotta" />
              Ships from {seller.state}
            </li>
          </ul>
        </div>

        {/* Buy box */}
        <div>
          <Link
            href={`/products?category=${category.slug}`}
            className="text-xs font-bold tracking-[0.16em] text-terracotta uppercase transition-colors duration-150 hover:text-terracotta-dark"
          >
            {category.emoji} {category.name}
          </Link>
          <h1 className="mt-3 font-display text-3xl leading-tight font-semibold tracking-[-0.015em] text-ink sm:text-[2.6rem]">
            {product.title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            {hasRating && product.ratingAvg !== null ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <RatingStars
                    rating={product.ratingAvg}
                    size={15}
                    label={`Rated ${product.ratingAvg.toFixed(1)} out of 5`}
                  />
                  <span className="font-bold text-ink tabular-nums">{product.ratingAvg.toFixed(1)}</span>
                </span>
                <a href="#reviews" className="link-quiet">
                  {product.ratingCount} {product.ratingCount === 1 ? "review" : "reviews"}
                </a>
              </>
            ) : (
              <a href="#reviews" className="link-quiet">
                No reviews yet — be the first
              </a>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-4xl font-semibold text-ink tabular-nums">
              {formatINR(product.pricePaise)}
            </span>
            {product.mrpPaise && product.mrpPaise > product.pricePaise ? (
              <span className="text-lg text-muted line-through tabular-nums">
                <span className="sr-only">Original price </span>
                {formatINR(product.mrpPaise)}
              </span>
            ) : null}
            {off ? <Badge tone="forest">Save {off}%</Badge> : null}
          </div>
          <p className="mt-1 text-xs text-muted">Inclusive of all taxes · Shipping calculated per artisan at checkout</p>

          <p className="mt-5 leading-relaxed text-ink-soft">{product.description}</p>

          {lowStock ? (
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-mustard-soft px-3.5 py-1.5 text-xs font-semibold text-[#7a5310]">
              Only {product.stock} left — handmade in small batches
            </p>
          ) : null}

          {!user ? (
            <div className="mt-6 space-y-3">
              <Link href={`/login?next=${encodeURIComponent(nextPath)}`} className="btn btn-primary btn-lg w-full">
                Sign In to Add to Cart
              </Link>
              <p className="text-center text-sm text-muted">
                New to GramKala?{" "}
                <Link href={`/signup?next=${encodeURIComponent(nextPath)}`} className="link">
                  Create a free buyer account
                </Link>
              </p>
            </div>
          ) : user.role === "buyer" ? (
            <AddToCartForm productId={product.id} stock={product.stock} nextPath={nextPath} />
          ) : (
            <div className="mt-6">
              <Alert tone="info">
                You’re signed in as {user.role === "admin" ? "an admin" : "an artisan"}. Sign out and use a buyer
                account to add pieces to your cart.
              </Alert>
            </div>
          )}

          {/* Seller card */}
          <div className="mt-6 flex items-center gap-4 rounded-3xl border border-line bg-white p-4 shadow-card">
            {seller.photoUrl ? (
              <Photo
                src={seller.photoUrl}
                alt=""
                width={96}
                height={96}
                className="h-14 w-14 shrink-0 rounded-full object-cover object-center ring-2 ring-mustard"
              />
            ) : (
              <span
                aria-hidden="true"
                className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-forest-soft font-display text-lg font-semibold text-forest"
              >
                {initials(seller.shopName)}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">Made by</p>
              <Link
                href={`/artisans/${seller.slug}`}
                className="inline-flex items-center gap-1 font-display text-lg leading-tight font-semibold text-ink transition-colors duration-150 hover:text-terracotta"
              >
                {seller.shopName}
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <p className="flex items-center gap-1 text-sm text-muted">
                <MapPin size={13} aria-hidden="true" className="shrink-0" />
                <span className="truncate">{sellerLocation}</span>
              </p>
            </div>
          </div>

          <dl className="mt-6 space-y-2 rounded-3xl bg-parchment/70 p-5 text-sm">
            <div className="flex items-start gap-2.5">
              <ShieldCheck size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-forest" />
              <div>
                <dt className="inline font-semibold text-ink">Verified artisan. </dt>
                <dd className="inline text-ink-soft">Every shop is reviewed and approved by our admin team.</dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Truck size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-forest" />
              <div>
                <dt className="inline font-semibold text-ink">Fair shipping. </dt>
                <dd className="inline text-ink-soft">
                  Flat {formatINR(4900)} from this artisan, free when their items reach {formatINR(99900)}.
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <BadgeCheck size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-forest" />
              <div>
                <dt className="inline font-semibold text-ink">Fair to the maker. </dt>
                <dd className="inline text-ink-soft">
                  {Math.round((1 - COMMISSION_RATE) * 100)}% of the item price goes to {seller.shopName}.
                </dd>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Sparkles size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-forest" />
              <div>
                <dt className="inline font-semibold text-ink">Demo payments. </dt>
                <dd className="inline text-ink-soft">
                  Pay by Cash on Delivery or simulated Demo UPI — no real money is charged.
                </dd>
              </div>
            </div>
          </dl>
        </div>
      </div>

      {/* About */}
      <section
        aria-labelledby="about-heading"
        className="mt-14 grid gap-8 border-t border-line pt-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14"
      >
        <div>
          <p className="eyebrow">The details</p>
          <h2 id="about-heading" className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
            About This Piece
          </h2>
          <p className="mt-4 max-w-2xl leading-relaxed break-words text-ink-soft">{product.description}</p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
            Because every piece is handmade in small batches, colours, textures and sizes may vary slightly from
            the photos — that is the mark of a real maker.
          </p>
        </div>
        <div className="rounded-3xl border border-line bg-white p-6 shadow-card">
          <dl className="space-y-3.5 text-sm">
            <div className="flex items-start justify-between gap-4">
              <dt className="text-muted">Craft</dt>
              <dd className="text-right font-semibold text-ink">{seller.craftType}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-muted">Category</dt>
              <dd className="text-right font-semibold text-ink">{category.name}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-muted">Made in</dt>
              <dd className="text-right font-semibold text-ink">{sellerLocation}</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-muted">Lead time</dt>
              <dd className="text-right font-semibold text-ink">Dispatched by the artisan in 2–4 days</dd>
            </div>
            <div className="flex items-start justify-between gap-4">
              <dt className="text-muted">Payment</dt>
              <dd className="text-right font-semibold text-ink">COD or Demo UPI</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Reviews */}
      <section id="reviews" aria-labelledby="reviews-heading" className="mt-14 border-t border-line pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">From buyers</p>
            <h2 id="reviews-heading" className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
              Reviews for This Piece
            </h2>
            <p className="mt-2 max-w-xl text-sm text-muted">
              Only buyers whose order was delivered can leave a review, and each delivered item can be reviewed
              once.
            </p>
          </div>
          {hasRating && product.ratingAvg !== null ? (
            <div className="flex items-center gap-3">
              <span className="font-display text-5xl font-semibold text-ink tabular-nums">
                {product.ratingAvg.toFixed(1)}
              </span>
              <div>
                <RatingStars
                  rating={product.ratingAvg}
                  size={17}
                  label={`Rated ${product.ratingAvg.toFixed(1)} out of 5 from ${product.ratingCount} ${product.ratingCount === 1 ? "review" : "reviews"}`}
                />
                <p className="mt-1 text-xs text-muted">
                  {product.ratingCount} verified {product.ratingCount === 1 ? "review" : "reviews"}
                </p>
              </div>
            </div>
          ) : null}
        </div>

        {reviews.length > 0 ? (
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            {reviews.map((review) => (
              <article key={review.id} className="rounded-3xl border border-line bg-white p-5 shadow-card">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest-soft text-sm font-bold text-forest"
                  >
                    {initials(review.buyerName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{maskBuyerName(review.buyerName)}</p>
                    <p className="text-xs text-muted">
                      Verified buyer · {formatDate(review.createdAt)}
                    </p>
                  </div>
                  <div className="ml-auto shrink-0">
                    <RatingStars rating={review.rating} size={13} label={`Rated ${review.rating} out of 5`} />
                  </div>
                </div>
                <p className="mt-3 text-sm leading-relaxed break-words text-ink-soft">{review.body}</p>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-7 rounded-3xl border border-dashed border-ink/20 bg-white/60 px-6 py-10 text-center">
            <p className="font-display text-xl font-semibold text-ink">No reviews yet</p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              Delivered buyers can share their experience here. Order this piece to be the first to review it.
            </p>
          </div>
        )}
      </section>

      {/* Related */}
      {related.length > 0 ? (
        <section aria-labelledby="related-heading" className="mt-14 border-t border-line pt-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">You may also like</p>
              <h2 id="related-heading" className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
                More from {category.name}
              </h2>
            </div>
            <Link href={`/products?category=${category.slug}`} className="btn btn-soft btn-sm">
              View category
            </Link>
          </div>
          <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
