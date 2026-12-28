import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ChevronDown, Sparkles } from "lucide-react";
import { Alert } from "@/components/alert";
import { Badge } from "@/components/badges";
import { LoginForm } from "@/components/login-form";
import { demoLoginAction } from "@/lib/actions/auth-actions";
import { getCurrentUser, homeForRole } from "@/lib/auth";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/lib/constants";

export const metadata: Metadata = { title: "Sign In" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PRIMARY_EMAILS = [
  "buyer@gramkala.test",
  "lakshmi@gramkala.test",
  "admin@gramkala.test",
];

function sanitizeNext(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) return null;
  return trimmed.slice(0, 200);
}

const ROLE_TONES = { buyer: "forest", seller: "terracotta", admin: "ink" } as const;

export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  if (user) redirect(homeForRole(user.role));

  const params = await searchParams;
  const nextPath = sanitizeNext(params.next);
  const demoError = params.error === "demo-unavailable";

  const primaryAccounts = DEMO_ACCOUNTS.filter((account) => PRIMARY_EMAILS.includes(account.email));
  const moreAccounts = DEMO_ACCOUNTS.filter((account) => !PRIMARY_EMAILS.includes(account.email));

  return (
    <>
      <p className="eyebrow">Welcome back</p>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">
        Sign In to GramKala
      </h1>
      <p className="mt-3 text-ink-soft">
        Track your orders, review delivered pieces and keep supporting women artisans.
      </p>

      <div className="mt-5 space-y-3">
        {demoError ? (
          <Alert tone="error">
            Demo sign-in isn’t available right now. Use the email and password form below with a demo account.
          </Alert>
        ) : null}
        {nextPath?.startsWith("/seller") ? (
          <Alert tone="info">
            Artisans: sign in with your artisan account to open your studio. New artisan?{" "}
            <Link href="/signup?role=seller" className="link">
              Apply here
            </Link>
            .
          </Alert>
        ) : null}
        {nextPath?.startsWith("/admin") ? (
          <Alert tone="info">Admin area: sign in with the admin account to continue.</Alert>
        ) : null}
      </div>

      <LoginForm nextPath={nextPath} />

      <p className="mt-6 text-sm text-muted">
        New to GramKala?{" "}
        <Link
          href={nextPath ? `/signup?next=${encodeURIComponent(nextPath)}` : "/signup"}
          className="link"
        >
          Create a free account
        </Link>
      </p>

      <section className="card mt-8 p-5" aria-labelledby="demo-accounts-heading">
        <div className="flex items-center gap-2">
          <Sparkles size={17} aria-hidden="true" className="text-terracotta" />
          <h2 id="demo-accounts-heading" className="font-display text-lg font-semibold text-ink">
            Try a Demo Account
          </h2>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          One click signs you in — no password needed. Every demo account uses the password{" "}
          <code translate="no" className="rounded-md bg-parchment px-1.5 py-0.5 text-xs font-semibold text-ink">
            {DEMO_PASSWORD}
          </code>
          .
        </p>

        <div className="mt-4 space-y-2">
          {primaryAccounts.map((account) => (
            <form key={account.email} action={demoLoginAction}>
              <input type="hidden" name="email" value={account.email} />
              {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
              <button
                type="submit"
                className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-line bg-[#fffdf8] px-4 py-3 text-left transition-colors duration-150 hover:border-terracotta/50 hover:bg-terracotta-soft/40"
              >
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                    {account.name}
                    <Badge tone={ROLE_TONES[account.role]}>{account.label}</Badge>
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted">{account.description}</span>
                </span>
                <ArrowRight
                  size={16}
                  aria-hidden="true"
                  className="shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-terracotta"
                />
              </button>
            </form>
          ))}
        </div>

        <details className="group mt-3">
          <summary className="inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-terracotta transition-colors duration-150 hover:text-terracotta-dark">
            More demo accounts
            <ChevronDown size={15} aria-hidden="true" className="transition-transform duration-200 group-open:rotate-180" />
          </summary>
          <div className="mt-3 space-y-2">
            {moreAccounts.map((account) => (
              <form key={account.email} action={demoLoginAction}>
                <input type="hidden" name="email" value={account.email} />
              {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
                <button
                  type="submit"
                  className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-line bg-[#fffdf8] px-4 py-3 text-left transition-colors duration-150 hover:border-terracotta/50 hover:bg-terracotta-soft/40"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
                      {account.name}
                      <Badge tone={ROLE_TONES[account.role]}>{account.label}</Badge>
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted">{account.description}</span>
                  </span>
                  <ArrowRight
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-terracotta"
                  />
                </button>
              </form>
            ))}
          </div>
        </details>
      </section>
    </>
  );
}
