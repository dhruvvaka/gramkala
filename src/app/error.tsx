"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RotateCcw, TriangleAlert } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-cream px-5 py-16">
      <main id="main" tabIndex={-1} className="w-full max-w-xl text-center">
        <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-terracotta-soft text-terracotta-dark">
          <TriangleAlert size={30} aria-hidden="true" />
        </span>
        <p className="eyebrow mt-6">Something went wrong</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">
          A thread came loose.
        </h1>
        <p className="mx-auto mt-4 max-w-md leading-relaxed text-ink-soft">
          We hit an unexpected error while loading this page. Try again — if it keeps happening, head back to the
          storefront and try a different route.
        </p>
        {error.digest ? (
          <p className="mt-3 text-xs text-muted">
            Reference: <code translate="no">{error.digest}</code>
          </p>
        ) : null}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="btn btn-primary btn-lg">
            <RotateCcw size={17} aria-hidden="true" />
            Try Again
          </button>
          <Link href="/" className="btn btn-outline btn-lg">
            <Home size={17} aria-hidden="true" />
            Back to Home
          </Link>
        </div>
      </main>
    </div>
  );
}
