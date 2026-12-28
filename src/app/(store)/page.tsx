import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Heart,
  Leaf,
  ShieldCheck,
  Sprout,
  Truck,
} from "lucide-react";
import { ArtisanCard } from "@/components/artisan-card";
import { Photo } from "@/components/media";
import { ProductCard } from "@/components/product-card";
import { getHomeStats, listArtisans, listCategories, listProducts } from "@/lib/catalog";

const VALUE_PROPS = [
  {
    icon: ShieldCheck,
    title: "Verified Artisans",
    text: "Our admin team reviews every shop before it goes live.",
  },
  {
    icon: Heart,
    title: "90% Goes to the Maker",
    text: "We keep a flat 10% commission on each item sold — nothing more.",
  },
  {
    icon: Truck,
    title: "Free Shipping over ₹999",
    text: "Flat ₹49 per artisan below that, with no hidden charges.",
  },
  {
    icon: Leaf,
    title: "Made in Small Batches",
    text: "Handmade pieces, natural materials and time-honoured craft.",
  },
];

const STEPS = [
  {
    number: "01",
    title: "Fill one cart",
    text: "Add handmade pieces from as many artisans as you like — it is still a single checkout.",
  },
  {
    number: "02",
    title: "We split it fairly",
    text: "Each artisan gets their own sub-order, packs their own pieces and keeps 90% of the item price.",
  },
  {
    number: "03",
    title: "Follow it home",
    text: "Track every sub-order from accepted to delivered, then review the piece you loved.",
  },
];

export default function HomePage() {
  const categories = listCategories();
  const featured = listProducts({ limit: 8 });
  const artisans = listArtisans().slice(0, 3);
  const stats = getHomeStats();
  const heroArtisan = artisans[0];

  return (
    <>
      {/* Hero */}
      <section className="hero-wash relative overflow-hidden">
        <div className="wrap grid items-center gap-12 py-12 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 lg:py-20">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-terracotta/20 bg-white/70 px-3.5 py-1.5 text-xs font-bold tracking-[0.14em] text-terracotta uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-terracotta" aria-hidden="true" />
              Handmade by rural women artisans
            </p>
            <h1 className="mt-6 font-display text-[2.65rem] leading-[1.04] font-semibold tracking-[-0.02em] text-ink sm:text-6xl xl:text-[4.3rem]">
              Crafted by her hands, <em className="text-terracotta italic">carried to your home.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-soft">
              Handloom, clay, jewellery, folk art and small-batch essentials made by women artisans
              across India. Every piece tells you who made it — and pays her fairly.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/products" className="btn btn-primary btn-lg">
                Shop Handmade
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link href="/artisans" className="btn btn-outline btn-lg">
                Meet the Artisans
              </Link>
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-line pt-6">
              <div>
                <dt className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">
                  Verified artisans
                </dt>
                <dd className="mt-1.5 font-display text-3xl font-semibold text-forest tabular-nums">
                  {stats.artisanCount}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">
                  Handmade pieces
                </dt>
                <dd className="mt-1.5 font-display text-3xl font-semibold text-forest tabular-nums">
                  {stats.productCount}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">
                  States represented
                </dt>
                <dd className="mt-1.5 font-display text-3xl font-semibold text-forest tabular-nums">
                  {stats.stateCount}
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-[34rem] lg:max-w-none">
            <div className="grid grid-cols-12 gap-3 sm:gap-4">
              <div className="col-span-8">
                <div className="relative aspect-[4/5] overflow-hidden rounded-[2.25rem] bg-sand shadow-lift">
                  <Photo
                    src="/images/artisans/a-weaving-woman.jpg"
                    alt="A woman weaving a patterned carpet on a traditional handloom"
                    width={900}
                    height={600}
                    priority
                    className="h-full w-full object-cover object-[68%_50%]"
                  />
                </div>
              </div>
              <div className="col-span-4 flex flex-col gap-3 pt-8 sm:gap-4 sm:pt-12">
                <div className="aspect-square overflow-hidden rounded-[1.75rem] bg-sand shadow-card">
                  <Photo
                    src="/images/products/p-necklace2.jpg"
                    alt=""
                    width={500}
                    height={500}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="aspect-[4/5] overflow-hidden rounded-[1.75rem] bg-sand shadow-card">
                  <Photo
                    src="/images/products/p-madhubani.jpg"
                    alt=""
                    width={500}
                    height={625}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>

            {heroArtisan && (
              <div className="absolute bottom-5 left-4 flex items-center gap-3 rounded-2xl border border-line bg-white/95 px-3.5 py-2.5 shadow-lift sm:-left-2 sm:bottom-7 sm:px-4 sm:py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1 text-xs font-semibold text-forest">
                    <BadgeCheck size={13} aria-hidden="true" />
                    Verified artisan
                  </p>
                  <p className="truncate font-display text-base leading-tight font-semibold text-ink">
                    {heroArtisan.shopName}
                  </p>
                  <p className="truncate text-xs text-muted">
                    {heroArtisan.village}, {heroArtisan.state}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Value props */}
      <section aria-label="Why shop with GramKala" className="border-y border-line bg-parchment/70">
        <div className="wrap grid gap-x-6 gap-y-5 py-7 sm:grid-cols-2 lg:grid-cols-4">
          {VALUE_PROPS.map((item) => (
            <div key={item.title} className="flex items-start gap-3.5">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white text-terracotta shadow-card">
                <item.icon size={20} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-sans text-sm font-bold text-ink">{item.title}</h2>
                <p className="mt-0.5 text-sm leading-relaxed text-muted">{item.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="wrap py-14 lg:py-20" aria-labelledby="categories-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Shop by craft</p>
            <h2 id="categories-heading" className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
              Find something made by hand
            </h2>
          </div>
          <Link href="/products" className="btn btn-soft btn-sm">
            Browse all products
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {categories.map((category) => (
            <li key={category.id}>
              <Link
                href={`/products?category=${category.slug}`}
                className="group flex h-full flex-col rounded-[1.5rem] border border-line bg-white p-2.5 shadow-card transition-shadow duration-200 hover:shadow-lift"
              >
                <div className="relative aspect-square overflow-hidden rounded-[1.1rem] bg-sand">
                  {category.imageUrl ? (
                    <Photo
                      src={category.imageUrl}
                      alt=""
                      width={400}
                      height={400}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                    />
                  ) : null}
                  <span
                    aria-hidden="true"
                    className="absolute top-2 left-2 grid h-8 w-8 place-items-center rounded-full bg-white/95 text-base shadow-card"
                  >
                    {category.emoji}
                  </span>
                </div>
                <div className="flex flex-1 flex-col px-1 pt-3 pb-1.5">
                  <h3 className="font-display text-[0.98rem] leading-snug font-semibold text-ink transition-colors duration-150 group-hover:text-terracotta">
                    {category.name}
                  </h3>
                  <p className="mt-auto pt-1.5 text-xs text-muted">
                    {category.productCount} {category.productCount === 1 ? "piece" : "pieces"}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Featured products */}
      <section className="border-y border-line/80 bg-parchment/60 py-14 lg:py-20" aria-labelledby="featured-heading">
        <div className="wrap">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Fresh from the loom, kiln & studio</p>
              <h2 id="featured-heading" className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
                New &amp; loved pieces
              </h2>
              <p className="mt-2 max-w-xl text-ink-soft">
                A rotating shelf of the latest handmade arrivals from our verified artisans.
              </p>
            </div>
            <Link href="/products" className="btn btn-soft btn-sm">
              View all products
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-9 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">
            {featured.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="wrap py-14 lg:py-20" aria-labelledby="how-heading">
        <div className="band-forest on-dark relative overflow-hidden rounded-[2.5rem] px-6 py-12 text-cream sm:px-10 lg:px-14 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14">
            <div>
              <p className="eyebrow text-mustard">How GramKala works</p>
              <h2 id="how-heading" className="mt-3 font-display text-3xl font-semibold text-cream sm:text-4xl">
                A fair shelf for makers who live far from big markets.
              </h2>
              <p className="mt-4 max-w-md leading-relaxed text-cream/80">
                One cart can hold pieces from several artisans. We split the order automatically,
                charge a flat 10% fee and route every piece to the woman who made it.
              </p>
              <div className="mt-7 inline-flex items-center gap-3 rounded-2xl border border-cream/15 bg-cream/5 px-4 py-3 text-sm text-cream/85">
                <Sprout size={18} aria-hidden="true" className="shrink-0 text-mustard" />
                <span>
                  Across {stats.craftCount} crafts in {stats.stateCount} states — {stats.artisanCount} artisans
                  and counting.
                </span>
              </div>
            </div>

            <ol className="grid gap-4 sm:grid-cols-3">
              {STEPS.map((step) => (
                <li
                  key={step.number}
                  className="flex flex-col rounded-[1.75rem] border border-cream/15 bg-cream/[0.06] p-5"
                >
                  <span className="font-display text-3xl font-semibold text-mustard tabular-nums">
                    {step.number}
                  </span>
                  <h3 className="mt-3 font-display text-xl font-semibold text-cream">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-cream/75">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Artisans */}
      <section className="wrap pb-14 lg:pb-20" aria-labelledby="artisans-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">The hands behind the craft</p>
            <h2 id="artisans-heading" className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
              Meet a few of our artisans
            </h2>
          </div>
          <Link href="/artisans" className="btn btn-soft btn-sm">
            Meet all artisans
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {artisans.map((artisan) => (
            <ArtisanCard key={artisan.id} artisan={artisan} />
          ))}
        </div>
      </section>

      {/* Sell CTA */}
      <section className="wrap pb-16 lg:pb-24" aria-labelledby="sell-heading">
        <div className="grid overflow-hidden rounded-[2.5rem] border border-line bg-white shadow-card lg:grid-cols-[1.08fr_0.92fr]">
          <div className="p-7 sm:p-10 lg:p-14">
            <p className="eyebrow">For artisans</p>
            <h2 id="sell-heading" className="mt-3 font-display text-3xl font-semibold text-ink sm:text-4xl">
              Make with your hands? Sell on GramKala.
            </h2>
            <p className="mt-4 max-w-lg leading-relaxed text-ink-soft">
              Create a free artisan account, share your craft and story, and list your first products.
              Our team verifies every application so buyers know they are supporting a real maker.
            </p>
            <ul className="mt-6 space-y-2.5 text-sm text-ink-soft">
              {[
                "A free artisan account with your own shop page",
                "Flat 10% commission — no listing fees",
                "One dashboard for products, orders and earnings",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-forest-soft text-forest">
                    <Check size={12} strokeWidth={3} aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup?role=seller" className="btn btn-primary">
                Apply as an Artisan
              </Link>
              <Link href="/login?next=/seller" className="btn btn-outline">
                Artisan Sign In
              </Link>
            </div>
          </div>
          <div className="relative min-h-72 bg-sand lg:min-h-full">
            <Photo
              src="/images/artisans/a-clay.jpg"
              alt="An artisan shaping clay on a potter’s wheel"
              width={900}
              height={900}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>
        </div>
      </section>
    </>
  );
}
