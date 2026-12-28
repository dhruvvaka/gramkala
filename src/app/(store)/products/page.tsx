import type { Metadata } from "next";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { ProductCard } from "@/components/product-card";
import { SortSelect } from "@/components/sort-select";
import { listCategories, listProducts } from "@/lib/catalog";
import { PRODUCT_SORTS, type ProductSort } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Shop Handmade",
  description:
    "Shop handloom, pottery, jewellery, folk art, home decor and natural products made by verified rural women artisans across India.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function buildProductsUrl(params: { q?: string; category?: string; sort?: string }): string {
  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.category) query.set("category", params.category);
  if (params.sort && params.sort !== "newest") query.set("sort", params.sort);
  const encoded = query.toString();
  return encoded ? `/products?${encoded}` : "/products";
}

function chipClass(active: boolean): string {
  return `inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-colors duration-150 ${
    active
      ? "border-forest bg-forest text-cream"
      : "border-line bg-white text-ink-soft hover:border-ink/30 hover:text-ink"
  }`;
}

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const raw = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : "");

  const q = raw("q").trim().slice(0, 80);
  const categorySlug = raw("category");
  const sortRaw = raw("sort");
  const sort: ProductSort = PRODUCT_SORTS.some((option) => option.value === sortRaw)
    ? (sortRaw as ProductSort)
    : "newest";

  const categories = listCategories();
  const activeCategory = categories.find((category) => category.slug === categorySlug) ?? null;
  const products = listProducts({
    q: q || undefined,
    category: activeCategory?.slug,
    sort,
  });
  const totalProducts = categories.reduce((sum, category) => sum + (category.productCount ?? 0), 0);
  const hasFilters = Boolean(q || activeCategory || sort !== "newest");

  const heading = activeCategory
    ? activeCategory.name
    : q
      ? "Search Results"
      : "Shop All Handmade";
  const description = activeCategory
    ? activeCategory.description
    : "Handloom, clay, jewellery, folk art and small-batch essentials — each one made by a verified woman artisan.";

  return (
    <>
      <section className="hero-wash border-b border-line">
        <div className="wrap py-10 lg:py-14">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-1.5 text-sm text-muted">
              <li>
                <Link href="/" className="hover:text-terracotta">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="text-ink">
                {activeCategory ? activeCategory.name : "Shop"}
              </li>
            </ol>
          </nav>
          <p className="eyebrow mt-6">
            {activeCategory ? `${activeCategory.emoji} Craft category` : "Thoughtfully made across India"}
          </p>
          <h1 className="mt-2 max-w-3xl font-display text-4xl font-semibold tracking-[-0.02em] break-words text-ink sm:text-5xl">
            {q && !activeCategory ? (
              <>
                Results for <span className="text-terracotta">“{q}”</span>
              </>
            ) : (
              heading
            )}
          </h1>
          <p className="mt-3 max-w-2xl text-ink-soft">{description}</p>
        </div>
      </section>

      <section className="wrap py-8 lg:py-10" aria-label="Product filters and results">
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="navigation" aria-label="Filter by craft">
          <Link
            href={buildProductsUrl({ q, sort })}
            aria-current={!activeCategory ? "true" : undefined}
            className={chipClass(!activeCategory)}
          >
            All Crafts
            <span className="text-xs font-medium opacity-75 tabular-nums">{totalProducts}</span>
          </Link>
          {categories.map((category) => {
            const active = activeCategory?.id === category.id;
            return (
              <Link
                key={category.id}
                href={buildProductsUrl({ q, category: category.slug, sort })}
                aria-current={active ? "true" : undefined}
                className={chipClass(active)}
              >
                <span aria-hidden="true">{category.emoji}</span>
                {category.name}
                <span className="text-xs font-medium opacity-75 tabular-nums">{category.productCount}</span>
              </Link>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <form action="/products" method="get" role="search" className="relative w-full sm:max-w-md">
            {activeCategory ? <input type="hidden" name="category" value={activeCategory.slug} /> : null}
            {sort !== "newest" ? <input type="hidden" name="sort" value={sort} /> : null}
            <label htmlFor="catalog-search" className="sr-only">
              Search handmade products
            </label>
            <input
              id="catalog-search"
              name="q"
              type="search"
              defaultValue={q}
              placeholder="Search by product, craft or artisan…"
              autoComplete="off"
              className="field pr-24"
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm absolute top-1/2 right-1.5 -translate-y-1/2"
            >
              Search
            </button>
          </form>
          <SortSelect value={sort} />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
          <p aria-live="polite">
            Showing <span className="font-semibold text-ink tabular-nums">{products.length}</span>{" "}
            {products.length === 1 ? "piece" : "pieces"}
            {hasFilters ? (
              <>
                {" "}
                of <span className="tabular-nums">{totalProducts}</span>
              </>
            ) : null}
          </p>
          {hasFilters ? (
            <>
              <span aria-hidden="true" className="text-line">
                |
              </span>
              {q ? (
                <Link
                  href={buildProductsUrl({ category: activeCategory?.slug, sort })}
                  className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-soft px-3 py-1 text-xs font-semibold text-terracotta-dark transition-colors duration-150 hover:bg-terracotta hover:text-white"
                >
                  Search: “{q}”
                  <X size={12} aria-hidden="true" />
                  <span className="sr-only">Remove search filter</span>
                </Link>
              ) : null}
              {activeCategory ? (
                <Link
                  href={buildProductsUrl({ q, sort })}
                  className="inline-flex items-center gap-1.5 rounded-full bg-terracotta-soft px-3 py-1 text-xs font-semibold text-terracotta-dark transition-colors duration-150 hover:bg-terracotta hover:text-white"
                >
                  {activeCategory.name}
                  <X size={12} aria-hidden="true" />
                  <span className="sr-only">Remove category filter</span>
                </Link>
              ) : null}
              <Link href="/products" className="link text-xs">
                Clear All Filters
              </Link>
            </>
          ) : null}
        </div>

        {products.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-6">
            <EmptyState
              icon={Search}
              title="No pieces match your search"
              description={
                q
                  ? `We couldn’t find anything for “${q}”${activeCategory ? ` in ${activeCategory.name}` : ""}. Try a different word, or clear your filters to see every handmade piece.`
                  : "Nothing is listed here yet. Try another craft category, or browse everything on GramKala."
              }
              action={
                <>
                  <Link href="/products" className="btn btn-primary btn-sm">
                    Clear Search &amp; Filters
                  </Link>
                  <Link href="/artisans" className="btn btn-soft btn-sm">
                    Browse Artisans
                  </Link>
                </>
              }
            />
          </div>
        )}
      </section>
    </>
  );
}
