import Link from "next/link";

export function BrandMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <rect width="40" height="40" rx="13" fill="#b4532a" />
      <path
        d="M20 8.5c2.7 4.3 4.1 7.4 4.1 9.9a4.1 4.1 0 0 1-8.2 0c0-2.5 1.4-5.6 4.1-9.9Z"
        fill="#f8ebd0"
      />
      <path
        d="M9.2 22.2c3.3 1.5 7 2.3 10.8 2.3s7.5-.8 10.8-2.3c-1.5 5.3-5.8 8.3-10.8 8.3s-9.3-3-10.8-8.3Z"
        fill="#fbf7ef"
      />
    </svg>
  );
}

interface BrandProps {
  href?: string;
  tone?: "dark" | "light";
  compact?: boolean;
  markClassName?: string;
}

/** Wordmark + diya mark. `tone="light"` is for dark backgrounds. */
export function Brand({ href = "/", tone = "dark", compact = false, markClassName = "h-10 w-10" }: BrandProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 rounded-full focus-visible:outline-offset-4"
      aria-label="GramKala home"
    >
      <BrandMark className={markClassName} />
      <span className="flex flex-col leading-none">
        <span
          translate="no"
          className={`font-display text-[1.55rem] font-semibold tracking-[-0.02em] ${
            tone === "light" ? "text-cream" : "text-ink"
          }`}
        >
          GramKala
        </span>
        {!compact && (
          <span
            className={`mt-0.5 hidden text-[10px] font-semibold tracking-[0.2em] uppercase sm:block ${
              tone === "light" ? "text-cream/70" : "text-muted"
            }`}
          >
            Made by hand
          </span>
        )}
      </span>
    </Link>
  );
}
