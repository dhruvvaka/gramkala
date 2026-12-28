import Link from "next/link";
import { BadgeCheck, MapPin, Star } from "lucide-react";
import { formatINR } from "@/lib/format";
import type { ArtisanCardData } from "@/lib/types";
import { Badge } from "./badges";
import { Photo } from "./media";

interface ArtisanCardProps {
  artisan: ArtisanCardData;
  /** Optional starting price to show "From ₹…" in the footer. */
  fromPricePaise?: number | null;
}

export function ArtisanCard({ artisan, fromPricePaise = null }: ArtisanCardProps) {
  const location = [artisan.village, artisan.district, artisan.state].filter(Boolean).join(", ");
  const hasRating = artisan.ratingAvg !== null && artisan.ratingCount > 0;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[2rem] border border-line bg-white shadow-card transition-shadow duration-200 hover:shadow-lift">
      <Link
        href={`/artisans/${artisan.slug}`}
        aria-label={`Visit ${artisan.shopName} — ${artisan.craftType} in ${artisan.state}`}
        className="flex h-full flex-col rounded-[2rem] focus-visible:outline-offset-4"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-sand">
          {artisan.photoUrl ? (
            <Photo
              src={artisan.photoUrl}
              alt=""
              width={800}
              height={600}
              className="h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <div className="grid h-full w-full place-items-center bg-parchment font-display text-4xl text-forest">
              {artisan.shopName.slice(0, 1)}
            </div>
          )}
          <div className="absolute top-4 left-4">
            <Badge tone="forest" className="shadow-card">
              <BadgeCheck size={13} aria-hidden="true" />
              Verified Artisan
            </Badge>
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <p className="text-xs font-bold tracking-[0.14em] text-terracotta uppercase">{artisan.craftType}</p>
          <h3 className="mt-1.5 font-display text-xl font-semibold text-ink transition-colors duration-150 group-hover:text-terracotta">
            {artisan.shopName}
          </h3>
          <p className="mt-1.5 flex items-start gap-1.5 text-sm text-muted">
            <MapPin size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span className="line-clamp-2">{location}</span>
          </p>
          <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-soft">{artisan.story}</p>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-line/80 pt-4 text-sm">
            <span className="text-muted">
              {artisan.productCount} {artisan.productCount === 1 ? "piece" : "pieces"}
              {fromPricePaise ? (
                <>
                  {" "}
                  · from <span className="font-semibold text-ink tabular-nums">{formatINR(fromPricePaise)}</span>
                </>
              ) : null}
            </span>
            {hasRating && artisan.ratingAvg !== null ? (
              <span className="inline-flex items-center gap-1 font-semibold text-ink">
                <Star size={14} aria-hidden="true" className="fill-mustard text-mustard" />
                <span className="tabular-nums">{artisan.ratingAvg.toFixed(1)}</span>
                <span className="font-normal text-muted tabular-nums">({artisan.ratingCount})</span>
              </span>
            ) : (
              <span className="text-muted">New on GramKala</span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
