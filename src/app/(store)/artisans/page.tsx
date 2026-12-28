import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MapPin, Sparkles } from "lucide-react";
import { ArtisanCard } from "@/components/artisan-card";
import { EmptyState } from "@/components/empty-state";
import { getHomeStats, listArtisans } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Our Artisans",
  description:
    "Meet the verified rural women artisans of GramKala — weavers, potters, jewellery makers, folk artists and more.",
};

export default function ArtisansPage() {
  const artisans = listArtisans();
  const stats = getHomeStats();

  return (
    <>
      <section className="hero-wash border-b border-line">
        <div className="wrap py-12 lg:py-16">
          <p className="eyebrow">Our artisans</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-semibold tracking-[-0.02em] text-ink sm:text-5xl">
            Meet the women behind the craft
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-ink-soft">
            Every shop on GramKala belongs to a real maker in a village or small town. We visit, verify and
            approve each application before a single product goes live — so you always know whose hands made
            your piece.
          </p>
          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4 border-t border-line pt-6">
            <div>
              <dt className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Verified artisans</dt>
              <dd className="mt-1 font-display text-3xl font-semibold text-forest tabular-nums">
                {stats.artisanCount}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Crafts</dt>
              <dd className="mt-1 font-display text-3xl font-semibold text-forest tabular-nums">
                {stats.craftCount}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">States</dt>
              <dd className="mt-1 font-display text-3xl font-semibold text-forest tabular-nums">
                {stats.stateCount}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">Handmade pieces</dt>
              <dd className="mt-1 font-display text-3xl font-semibold text-forest tabular-nums">
                {stats.productCount}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="wrap py-12 lg:py-16" aria-labelledby="artisan-list-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Verified shops</p>
            <h2 id="artisan-list-heading" className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
              Every one of them is approved by our team
            </h2>
          </div>
          <Link href="/products" className="btn btn-soft btn-sm">
            Shop all pieces
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        {artisans.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {artisans.map((artisan) => (
              <ArtisanCard key={artisan.id} artisan={artisan} />
            ))}
          </div>
        ) : (
          <div className="mt-8">
            <EmptyState
              icon={Sparkles}
              title="No verified artisans yet"
              description="Our admin team is reviewing artisan applications. Please check back soon."
            />
          </div>
        )}
      </section>

      <section className="wrap pb-16 lg:pb-24" aria-labelledby="artisan-join-heading">
        <div className="band-forest on-dark flex flex-col gap-6 rounded-[2.5rem] px-6 py-10 text-cream sm:px-10 lg:flex-row lg:items-center lg:justify-between lg:px-14 lg:py-12">
          <div className="max-w-2xl">
            <p className="eyebrow text-mustard">For artisans</p>
            <h2 id="artisan-join-heading" className="mt-2 font-display text-3xl font-semibold text-cream sm:text-4xl">
              Do you make something with your hands?
            </h2>
            <p className="mt-3 leading-relaxed text-cream/80">
              Apply for a free artisan shop. Once our admin team verifies your application, you can list
              products, manage orders and track your earnings from one simple dashboard.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link href="/signup?role=seller" className="btn btn-lg bg-mustard text-ink hover:bg-[#e4b357]">
              Apply as an Artisan
            </Link>
            <Link href="/login?next=/seller" className="btn btn-outline btn-lg border-cream/30 text-cream hover:border-cream hover:bg-cream/10">
              Artisan Sign In
            </Link>
          </div>
        </div>
        <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-muted">
          <MapPin size={13} aria-hidden="true" />
          Artisans across {stats.stateCount} states are already selling on GramKala.
        </p>
      </section>
    </>
  );
}
