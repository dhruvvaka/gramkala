import Link from "next/link";
import { ArrowRight, Home, Search, Store } from "lucide-react";
import { Brand } from "@/components/brand";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-cream/95">
        <div className="wrap flex h-[4.5rem] items-center">
          <Brand />
        </div>
      </header>
      <main id="main" tabIndex={-1} className="hero-wash flex flex-1 items-center">
        <div className="wrap py-16 text-center lg:py-24">
          <p className="font-display text-7xl font-semibold text-terracotta tabular-nums sm:text-8xl">404</p>
          <p className="eyebrow mt-5">This page wandered off the path</p>
          <h1 className="mx-auto mt-3 max-w-2xl font-display text-4xl font-semibold tracking-[-0.02em] text-ink sm:text-5xl">
            We couldn’t find that page.
          </h1>
          <p className="mx-auto mt-4 max-w-xl leading-relaxed text-ink-soft">
            The link may be old, or the piece may have been archived by its artisan. Let’s get you back to something
            handmade.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn btn-primary btn-lg">
              <Home size={17} aria-hidden="true" />
              Back to Home
            </Link>
            <Link href="/products" className="btn btn-outline btn-lg">
              <Search size={17} aria-hidden="true" />
              Shop Handmade
            </Link>
            <Link href="/artisans" className="btn btn-soft btn-lg">
              <Store size={17} aria-hidden="true" />
              Meet the Artisans
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </main>
      <footer className="border-t border-line py-6 text-center text-xs text-muted">
        © {new Date().getFullYear()} GramKala · A college PBL project.
      </footer>
    </div>
  );
}
