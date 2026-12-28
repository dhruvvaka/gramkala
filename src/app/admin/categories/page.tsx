import type { Metadata } from "next";
import { Tags } from "lucide-react";
import { Badge } from "@/components/badges";
import { CategoryForm } from "@/components/category-form";
import { listAllCategories } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Categories" };

export default async function AdminCategoriesPage() {
  await requireAdmin();
  const categories = listAllCategories();

  return (
    <div className="wrap py-10 lg:py-14">
      <p className="eyebrow">Admin Console</p>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">Categories</h1>
      <p className="mt-2 max-w-2xl text-ink-soft">
        Categories power the storefront navigation, catalog filters and artisan product forms. New categories are
        available to artisans immediately.
      </p>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section aria-labelledby="category-list-heading">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-2xl bg-forest-soft text-forest">
              <Tags size={18} aria-hidden="true" />
            </span>
            <h2 id="category-list-heading" className="font-display text-2xl font-semibold text-ink">
              All Categories
            </h2>
            <Badge tone="forest">{categories.length}</Badge>
          </div>

          <ul className="mt-4 space-y-3">
            {categories.map((category) => (
              <li key={category.id} className="card flex items-start gap-4 p-4 sm:p-5">
                <span
                  aria-hidden="true"
                  className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-parchment text-2xl"
                >
                  {category.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-display text-lg leading-tight font-semibold text-ink">{category.name}</h3>
                    <code translate="no" className="rounded-md bg-parchment px-1.5 py-0.5 text-xs text-muted">
                      /{category.slug}
                    </code>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{category.description}</p>
                  <p className="mt-2 text-xs font-semibold text-muted">
                    {category.productCount ?? 0} live {(category.productCount ?? 0) === 1 ? "product" : "products"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <aside className="card p-5 sm:p-6 lg:sticky lg:top-32" aria-labelledby="add-category-heading">
          <h2 id="add-category-heading" className="font-display text-xl font-semibold text-ink">
            Add a Category
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Keep names short and buyer-friendly. Every category gets its own page in the storefront.
          </p>
          <div className="mt-5">
            <CategoryForm />
          </div>
        </aside>
      </div>
    </div>
  );
}
