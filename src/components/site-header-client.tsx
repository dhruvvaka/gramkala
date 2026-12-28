"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  Store,
  Truck,
  X,
} from "lucide-react";
import { logoutAction } from "@/lib/actions/auth-actions";
import type { Role } from "@/lib/types";
import { Brand } from "./brand";

interface SiteHeaderClientProps {
  name: string | null;
  role: Role | null;
  cartCount: number;
}

const NAV_LINKS = [
  { href: "/products", label: "Shop All" },
  { href: "/artisans", label: "Artisans" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/signup?role=seller", label: "Sell on GramKala" },
];

const ACCOUNT_LINKS: Record<Role, { href: string; label: string; icon: typeof Package }> = {
  buyer: { href: "/account/orders", label: "My Orders", icon: Package },
  seller: { href: "/seller", label: "Artisan Studio", icon: Store },
  admin: { href: "/admin", label: "Admin Console", icon: LayoutDashboard },
};

function isActivePath(pathname: string, href: string): boolean {
  if (href.includes("#") || href.includes("?")) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeaderClient({ name, role, cartCount }: SiteHeaderClientProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Close the mobile menu when navigation lands on a new route (adjust state during render).
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const account = role ? ACCOUNT_LINKS[role] : null;
  const AccountIcon = account?.icon;
  const firstName = name ? name.split(" ")[0] : null;
  const cartLabel =
    cartCount > 0 ? `Cart, ${cartCount} ${cartCount === 1 ? "item" : "items"}` : "Cart, empty";

  return (
    <>
      <div className="bg-forest text-cream">
        <div className="wrap flex h-9 items-center justify-center gap-2 text-xs font-medium sm:justify-between">
          <p className="truncate">College PBL demo · Demo payments only — no real money is charged.</p>
          <p className="hidden shrink-0 items-center gap-1.5 text-cream/85 sm:flex">
            <Truck size={14} aria-hidden="true" />
            Free shipping from each artisan over ₹999
          </p>
        </div>
      </div>

      <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-blur-md">
        <div className="wrap flex h-[4.5rem] items-center gap-4 lg:gap-6">
          <Brand />

          <nav aria-label="Primary" className="ml-2 hidden items-center gap-7 lg:flex">
            {NAV_LINKS.map((link) => {
              const active = isActivePath(pathname, link.href);
              const isJoin = link.href.startsWith("/signup");
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`text-sm font-semibold whitespace-nowrap transition-colors duration-150 hover:text-terracotta ${
                    isJoin
                      ? "text-terracotta"
                      : active
                        ? "text-ink underline decoration-terracotta decoration-2 underline-offset-[10px]"
                        : "text-ink-soft"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <form action="/products" method="get" role="search" className="relative hidden xl:block">
              <label htmlFor="site-search" className="sr-only">
                Search products and artisans
              </label>
              <input
                id="site-search"
                name="q"
                type="search"
                placeholder="Search sarees, pottery, artisans…"
                autoComplete="off"
                className="w-52 rounded-full border border-ink/15 bg-white/80 py-2 pr-10 pl-4 text-sm text-ink transition-colors duration-150 placeholder:text-muted/80 hover:border-ink/30 focus-visible:border-terracotta focus-visible:ring-2 focus-visible:ring-terracotta/25 focus-visible:outline-none 2xl:w-64"
              />
              <button
                type="submit"
                aria-label="Search"
                className="absolute top-1/2 right-1 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-ink-soft transition-colors duration-150 hover:bg-terracotta hover:text-white"
              >
                <Search size={16} aria-hidden="true" />
              </button>
            </form>

            <Link href="/cart" className="icon-btn relative" aria-label={cartLabel} title="Cart">
              <ShoppingBag size={20} aria-hidden="true" />
              {cartCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 min-w-5 rounded-full bg-terracotta px-1.5 text-center text-[11px] leading-5 font-bold text-white tabular-nums"
                >
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </Link>

            <div className="hidden items-center gap-2 lg:flex">
              {name && role && account && AccountIcon ? (
                <>
                  <Link href={account.href} className="btn btn-soft btn-sm" title={account.label}>
                    <AccountIcon size={15} aria-hidden="true" />
                    <span className="max-w-28 truncate">{role === "buyer" ? firstName : account.label}</span>
                  </Link>
                  <form action={logoutAction}>
                    <button type="submit" className="icon-btn" aria-label="Sign out" title="Sign out">
                      <LogOut size={18} aria-hidden="true" />
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/login" className="btn btn-ghost btn-sm">
                    Sign In
                  </Link>
                  <Link href="/signup" className="btn btn-primary btn-sm">
                    Join Free
                  </Link>
                </>
              )}
            </div>

            <Link
              href="/products"
              className="icon-btn hidden lg:inline-flex xl:hidden"
              aria-label="Search products"
              title="Search products"
            >
              <Search size={19} aria-hidden="true" />
            </Link>

            <button
              ref={menuButtonRef}
              type="button"
              className="icon-btn lg:hidden"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {open && (
          <div
            id="mobile-menu"
            className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain border-t border-line bg-cream lg:hidden"
          >
            <div className="wrap space-y-5 py-5">
              <form action="/products" method="get" role="search" className="relative">
                <label htmlFor="mobile-search" className="sr-only">
                  Search products and artisans
                </label>
                <input
                  id="mobile-search"
                  name="q"
                  type="search"
                  placeholder="Search sarees, pottery, artisans…"
                  autoComplete="off"
                  className="field pr-12"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="absolute top-1/2 right-1.5 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-terracotta text-white transition-colors duration-150 hover:bg-terracotta-dark"
                >
                  <Search size={16} aria-hidden="true" />
                </button>
              </form>

              <nav aria-label="Mobile" className="flex flex-col">
                {NAV_LINKS.map((link) => {
                  const active = isActivePath(pathname, link.href);
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center justify-between border-b border-line/70 py-3 text-base font-medium transition-colors duration-150 hover:text-terracotta ${
                        active ? "text-terracotta" : "text-ink"
                      }`}
                    >
                      {link.label}
                      <ChevronRight size={18} aria-hidden="true" className="text-muted" />
                    </Link>
                  );
                })}
              </nav>

              <div className="flex flex-col gap-2">
                {name && role && account && AccountIcon ? (
                  <>
                    <p className="text-sm text-muted">
                      Signed in as <span className="font-semibold text-ink">{name}</span>
                    </p>
                    <Link href={account.href} className="btn btn-soft w-full" onClick={() => setOpen(false)}>
                      <AccountIcon size={16} aria-hidden="true" />
                      {account.label}
                    </Link>
                    <form action={logoutAction}>
                      <button type="submit" className="btn btn-outline w-full">
                        <LogOut size={16} aria-hidden="true" />
                        Sign Out
                      </button>
                    </form>
                  </>
                ) : (
                  <>
                    <Link href="/login" className="btn btn-outline w-full" onClick={() => setOpen(false)}>
                      Sign In
                    </Link>
                    <Link href="/signup" className="btn btn-primary w-full" onClick={() => setOpen(false)}>
                      Create Account
                    </Link>
                    <Link
                      href="/signup?role=seller"
                      className="btn btn-ghost w-full"
                      onClick={() => setOpen(false)}
                    >
                      Apply as an Artisan
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
