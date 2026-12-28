import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, ChevronRight, MapPin, Package, Star } from "lucide-react";
import { Badge } from "@/components/badges";
import { EmptyState } from "@/components/empty-state";
import { Photo } from "@/components/media";
import { ProductCard } from "@/components/product-card";
import { getArtisanBySlug, listArtisanProducts } from "@/lib/catalog";
import { formatDate, initials } from "@/lib/format";

interface ArtisanPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ArtisanPageProps): Promise<Metadata> {
  const { slug } = await params;
  const artisan = getArtisanBySlug(slug);
  if (!artisan) return { title: "Artisan Not Found" };
  return {
    title: `${artisan.shopName} — ${artisan.craftType}`,
    description: artisan.story.slice(0, 158),
  };
}

export default async function ArtisanPage({ params }: ArtisanPageProps) {
  const { slug } = await params;
  const artisan = getArtisanBySlug(slug);
  if (!artisan) notFound();

  const products = listArtisanProducts(artisan.id);
  const location = [artisan.village, artisan.district, artisan.state].filter(Boolean).join(", ");
  const hasRating = artisan.ratingAvg !== null && artisan.ratingCount > 0;

  return (
    <div className="wrap py-8 lg:py-12">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
          <li>
            <Link href="/artisans" className="transition-colors duration-150 hover:text-terracotta">
              Artisans
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight size={14} />
          </li>
          <li aria-current="page" className="max-w-60 truncate text-ink sm:max-w-md">
            {artisan.shopName}
          </li>
        </ol>
      </nav>

      <section className="card mt-6 overflow-hidden" aria-labelledby="artisan-heading">
        <div className="grid lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)]">
          <div className="relative min-h-72 bg-sand lg:min-h-full">
            {artisan.photoUrl ? (
              <Photo
                src={artisan.photoUrl}
                alt={`${artisan.shopName} at work`}
                width={900}
                height={1100}
                priority
                className="absolute inset-0 h-full w-full object-cover object-center"
              />
            ) : (
              <div className="bg-dots absolute inset-0 grid place-items-center bg-parchment">
                <span aria-hidden="true" className="font-display text-6xl font-semibold text-forest">
                  {initials(artisan.shopName)}
                </span>
              </div>
            )}
            <div className="absolute top-4 left-4">
              <Badge tone="forest" className="shadow-card">
                <BadgeCheck size={13} aria-hidden="true" />
                Verified Artisan
              </Badge>
            </div>
          </div>

          <div className="p-6 sm:p-9 lg:p-10">
            <p className="eyebrow">{artisan.craftType}</p>
            <h1 id="artisan-heading" className="mt-2 font-display text-3xl font-semibold tracking-[-0.02em] text-ink sm:text-[2.6rem]">
              {artisan.shopName}
            </h1>
            <p className="mt-3 flex items-start gap-1.5 text-ink-soft">
              <MapPin size={17} aria-hidden="true" className="mt-1 shrink-0 text-terracotta" />
              <span>{location}</span>
            </p>

            <p className="mt-5 leading-relaxed break-words whitespace-pre-line text-ink-soft">{artisan.story}</p>

            <dl className="mt-7 grid grid-cols-2 gap-4 border-t border-line pt-6 sm:grid-cols-3">
              <div>
                <dt className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-muted uppercase">
                  <Package size={13} aria-hidden="true" />
                  Handmade pieces
                </dt>
                <dd className="mt-1.5 font-display text-2xl font-semibold text-ink tabular-nums">
                  {artisan.productCount}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-muted uppercase">
                  <Star size={13} aria-hidden="true" />
                  Buyer rating
                </dt>
                <dd className="mt-1.5 font-display text-2xl font-semibold text-ink tabular-nums">
                  {hasRating && artisan.ratingAvg !== null ? (
                    <>
                      {artisan.ratingAvg.toFixed(1)}
                      <span className="ml-1 font-sans text-xs font-medium text-muted">
                        ({artisan.ratingCount})
                      </span>
                    </>
                  ) : (
                    <span className="font-sans text-sm font-medium text-muted">No reviews yet</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-muted uppercase">
                  <BadgeCheck size={13} aria-hidden="true" />
                  Verified since
                </dt>
                <dd className="mt-1.5 font-display text-2xl font-semibold text-ink">
                  {artisan.verifiedAt ? formatDate(artisan.verifiedAt) : "—"}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className="mt-12" aria-labelledby="artisan-products-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">From this shop</p>
            <h2 id="artisan-products-heading" className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
              Pieces by {artisan.shopName}
            </h2>
          </div>
          <p className="text-sm text-muted">
            {products.length} {products.length === 1 ? "piece" : "pieces"} available
          </p>
        </div>

        {products.length > 0 ? (
          <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-7">
            <EmptyState
              icon={Package}
              title="No pieces listed yet"
              description={`${artisan.shopName} is preparing their first batch. In the meantime, explore other handmade pieces from our verified artisans.`}
              action={
                <Link href="/products" className="btn btn-primary btn-sm">
                  Browse All Products
                </Link>
              }
            />
          </div>
        )}
      </section>
    </div>
  );
}
