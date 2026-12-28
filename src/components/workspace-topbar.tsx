import type { ReactNode } from "react";
import Link from "next/link";
import { LogOut, Store } from "lucide-react";
import { logoutAction } from "@/lib/actions/auth-actions";
import { Badge } from "./badges";
import { Brand } from "./brand";

interface WorkspaceTopbarProps {
  brandHref: string;
  badgeLabel: string;
  badgeTone?: "forest" | "terracotta" | "ink";
  userName: string;
  nav: ReactNode;
}

/** Shared header for the Artisan Studio and Admin Console dashboards. */
export function WorkspaceTopbar({
  brandHref,
  badgeLabel,
  badgeTone = "terracotta",
  userName,
  nav,
}: WorkspaceTopbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur-md">
      <div className="wrap flex h-16 items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <Brand href={brandHref} compact />
          <span className="hidden sm:inline-flex">
            <Badge tone={badgeTone}>{badgeLabel}</Badge>
          </span>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link href="/" className="icon-btn" aria-label="View storefront" title="View storefront">
            <Store size={18} aria-hidden="true" />
          </Link>
          <span className="hidden max-w-44 truncate px-2 text-sm font-semibold text-ink md:block">
            {userName}
          </span>
          <form action={logoutAction}>
            <button type="submit" className="icon-btn" aria-label="Sign out" title="Sign out">
              <LogOut size={18} aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
      <div className="border-t border-line/70 bg-white/50">
        <div className="wrap no-scrollbar overflow-x-auto">{nav}</div>
      </div>
    </header>
  );
}
