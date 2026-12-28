import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignupForm } from "@/components/signup-form";
import { getCurrentUser, homeForRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Create Account" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function sanitizeNext(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) return null;
  return trimmed.slice(0, 200);
}

export default async function SignupPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  if (user) redirect(homeForRole(user.role));

  const params = await searchParams;
  const initialRole = params.role === "seller" ? "seller" : "buyer";
  const nextPath = sanitizeNext(params.next);

  return (
    <>
      <p className="eyebrow">{initialRole === "seller" ? "Artisan application" : "Join GramKala"}</p>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">
        Create Your Account
      </h1>
      <p className="mt-3 text-ink-soft">
        {initialRole === "seller"
          ? "Tell us about your craft and our admin team will verify your shop. It only takes a minute."
          : "Shop handmade pieces, follow every sub-order and review the things you love."}
      </p>

      <SignupForm initialRole={initialRole} nextPath={nextPath} />

      <p className="mt-6 rounded-2xl border border-line bg-parchment/60 px-4 py-3 text-center text-sm text-muted">
        Just exploring?{" "}
        <Link href="/login" className="link">
          Use a demo account
        </Link>{" "}
        to look around first.
      </p>
    </>
  );
}
