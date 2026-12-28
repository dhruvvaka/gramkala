"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface WorkspaceNavItem {
  href: string;
  label: string;
  badge?: number;
  exact?: boolean;
}

export function WorkspaceNav({ items }: { items: WorkspaceNavItem[] }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Dashboard" className="flex items-center gap-6">
      {items.map((item) => {
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 py-3 text-sm font-semibold whitespace-nowrap transition-colors duration-150 ${
              active
                ? "border-terracotta text-ink"
                : "border-transparent text-ink-soft hover:border-line hover:text-ink"
            }`}
          >
            {item.label}
            {item.badge ? (
              <span
                className={`rounded-full px-1.5 text-[11px] leading-5 font-bold tabular-nums ${
                  active ? "bg-terracotta text-white" : "bg-mustard-soft text-[#7a5310]"
                }`}
              >
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
