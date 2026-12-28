import Link from "next/link";
import { Info } from "lucide-react";
import { listCategories } from "@/lib/catalog";
import { SITE } from "@/lib/constants";
import { Brand } from "./brand";

export async function SiteFooter() {
  const categories = listCategories();
  const year = new Date().getFullYear();

  return (
    <footer className="band-forest on-dark mt-auto text-cream">
      <div className="wrap grid gap-10 py-14 lg:grid-cols-[1.3fr_0.9fr_0.7fr_1fr] lg:gap-12 lg:py-16">
        <div>
          <Brand tone="light" />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-cream/80">{SITE.tagline}</p>
          <p className="mt-5 inline-flex max-w-xs items-start gap-2.5 rounded-2xl border border-cream/15 bg-cream/5 px-3.5 py-3 text-xs leading-relaxed text-cream/80">
            <Info size={14} aria-hidden="true" className="mt-0.5 shrink-0 text-mustard" />
            <span>College PBL demo. Payments are simulated — no real money is charged.</span>
          </p>
        </div>

        <nav aria-labelledby="footer-shop">
          <h2 id="footer-shop" className="font-display text-base font-semibold text-cream">
            Shop by Craft
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={`/products?category=${category.slug}`}
                  className="text-cream/80 transition-colors duration-150 hover:text-mustard"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="footer-explore">
          <h2 id="footer-explore" className="font-display text-base font-semibold text-cream">
            Explore
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link href="/products" className="text-cream/80 transition-colors duration-150 hover:text-mustard">
                All Products
              </Link>
            </li>
            <li>
              <Link href="/artisans" className="text-cream/80 transition-colors duration-150 hover:text-mustard">
                Our Artisans
              </Link>
            </li>
            <li>
              <Link
                href="/#how-it-works"
                className="text-cream/80 transition-colors duration-150 hover:text-mustard"
              >
                How It Works
              </Link>
            </li>
            <li>
              <Link
                href="/signup?role=seller"
                className="text-cream/80 transition-colors duration-150 hover:text-mustard"
              >
                Sell on GramKala
              </Link>
            </li>
            <li>
              <Link href="/cart" className="text-cream/80 transition-colors duration-150 hover:text-mustard">
                Your Cart
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className="font-display text-base font-semibold text-cream">Demo Accounts</h2>
          <p className="mt-4 text-sm leading-relaxed text-cream/80">
            Try every role with one click on the sign-in page. All accounts use the password{" "}
            <code translate="no" className="rounded-md bg-cream/10 px-1.5 py-0.5 text-xs font-semibold text-mustard">
              demo1234
            </code>
            .
          </p>
          <ul className="mt-3 space-y-1.5 text-sm text-cream/80">
            <li>
              <span className="font-semibold text-cream">Buyer</span> ·{" "}
              <span translate="no">buyer@gramkala.test</span>
            </li>
            <li>
              <span className="font-semibold text-cream">Artisan</span> ·{" "}
              <span translate="no">lakshmi@gramkala.test</span>
            </li>
            <li>
              <span className="font-semibold text-cream">Admin</span> ·{" "}
              <span translate="no">admin@gramkala.test</span>
            </li>
          </ul>
          <Link
            href="/login"
            className="btn btn-sm mt-5 border border-cream/30 text-cream hover:bg-cream/10"
          >
            Open Sign In
          </Link>
        </div>
      </div>

      <div className="border-t border-cream/10">
        <div className="wrap flex flex-col gap-2 py-5 text-xs text-cream/70 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} GramKala · A college PBL project.</p>
          <p>Built with Next.js · Data model ready for Supabase Postgres.</p>
        </div>
      </div>
    </footer>
  );
}
