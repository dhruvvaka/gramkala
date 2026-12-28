"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PRODUCT_SORTS } from "@/lib/constants";

/**
 * Sort control for the catalog. Keeps the active sort in the URL so results are
 * shareable and the back button works.
 */
export function SortSelect({ value }: { value: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function handleChange(nextSort: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextSort === "newest") {
      params.delete("sort");
    } else {
      params.set("sort", nextSort);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <label htmlFor="catalog-sort" className="flex items-center gap-2 text-sm text-muted">
      <span className="font-medium whitespace-nowrap">Sort by</span>
      <select
        id="catalog-sort"
        name="sort"
        value={value}
        onChange={(event) => handleChange(event.target.value)}
        className="field-sm"
      >
        {PRODUCT_SORTS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
