"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Palette, ShoppingBag, UserPlus } from "lucide-react";
import { signupAction } from "@/lib/actions/auth-actions";
import { initialActionState } from "@/lib/actions/state";
import { SELLER_STATES } from "@/lib/constants";
import { Alert } from "./alert";
import { SubmitButton } from "./submit-button";

const cardClass =
  "flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-[#fffdf8] p-4 transition-colors duration-150 hover:border-terracotta/50 has-[:checked]:border-terracotta has-[:checked]:bg-terracotta-soft/50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-terracotta/60 has-[:focus-visible]:ring-offset-2";

interface SignupFormProps {
  initialRole: "buyer" | "seller";
  nextPath: string | null;
}

export function SignupForm({ initialRole, nextPath }: SignupFormProps) {
  const [state, formAction] = useActionState(signupAction, initialActionState);
  const [role, setRole] = useState<"buyer" | "seller">(initialRole);
  const isSeller = role === "seller";

  return (
    <form action={formAction} className="mt-7 space-y-5">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

      <div aria-live="polite" className="empty:hidden">
        {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      </div>

      <fieldset>
        <legend className="label">I want to…</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={cardClass}>
            <input
              type="radio"
              name="role"
              value="buyer"
              checked={role === "buyer"}
              onChange={() => setRole("buyer")}
              className="mt-1 h-4 w-4 shrink-0 accent-[#b4532a]"
            />
            <span className="min-w-0 text-sm">
              <span className="flex items-center gap-2 font-semibold text-ink">
                <ShoppingBag size={17} aria-hidden="true" className="text-terracotta" />
                Shop Handmade
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-muted">
                Buy from women artisans across India.
              </span>
            </span>
          </label>

          <label className={cardClass}>
            <input
              type="radio"
              name="role"
              value="seller"
              checked={role === "seller"}
              onChange={() => setRole("seller")}
              className="mt-1 h-4 w-4 shrink-0 accent-[#b4532a]"
            />
            <span className="min-w-0 text-sm">
              <span className="flex items-center gap-2 font-semibold text-ink">
                <Palette size={17} aria-hidden="true" className="text-terracotta" />
                Sell My Craft
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-muted">
                Open a free artisan shop after admin verification.
              </span>
            </span>
          </label>
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="signup-name" className="label">
            Full Name
          </label>
          <input
            id="signup-name"
            name="name"
            type="text"
            required
            autoComplete="name"
            maxLength={80}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="signup-email" className="label">
            Email Address
          </label>
          <input
            id="signup-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            spellCheck={false}
            placeholder="you@example.com"
            className="field"
          />
        </div>
      </div>

      <div>
        <label htmlFor="signup-password" className="label">
          Password
        </label>
        <input
          id="signup-password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          aria-describedby="signup-password-hint"
          className="field"
        />
        <p id="signup-password-hint" className="hint">
          Use at least 8 characters.
        </p>
      </div>

      {isSeller ? (
        <fieldset className="space-y-4 rounded-3xl border border-line bg-parchment/50 p-4 sm:p-5">
          <legend className="px-1 font-display text-lg font-semibold text-ink">
            Tell Us About Your Craft
          </legend>
          <Alert tone="info">
            Artisan applications are reviewed by our admin team. You can sign in right away, but products and
            orders unlock once your shop is verified.
          </Alert>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="signup-shop" className="label">
                Shop Name
              </label>
              <input
                id="signup-shop"
                name="shopName"
                type="text"
                required
                maxLength={80}
                autoComplete="organization"
                placeholder="e.g. Gita’s Handlooms"
                className="field"
              />
            </div>
            <div>
              <label htmlFor="signup-craft" className="label">
                What Do You Make?
              </label>
              <input
                id="signup-craft"
                name="craftType"
                type="text"
                required
                maxLength={60}
                autoComplete="off"
                placeholder="e.g. Handloom Weaving, Pottery…"
                className="field"
              />
            </div>
            <div>
              <label htmlFor="signup-state" className="label">
                State
              </label>
              <select
                id="signup-state"
                name="state"
                required
                defaultValue=""
                autoComplete="address-level1"
                className="field"
              >
                <option value="" disabled>
                  Select your state…
                </option>
                {SELLER_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="signup-village" className="label">
                Village / Town <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="signup-village"
                name="village"
                type="text"
                maxLength={80}
                autoComplete="address-level3"
                placeholder="e.g. Patnagarh"
                className="field"
              />
            </div>
          </div>
          <div>
            <label htmlFor="signup-story" className="label">
              Your Story
            </label>
            <textarea
              id="signup-story"
              name="story"
              required
              minLength={30}
              maxLength={1200}
              rows={4}
              autoComplete="off"
              placeholder="Tell buyers how you learnt your craft, what you make and where you work…"
              aria-describedby="signup-story-hint"
              className="field resize-y"
            />
            <p id="signup-story-hint" className="hint">
              At least 30 characters. Buyers will read this on your public shop page.
            </p>
          </div>
        </fieldset>
      ) : null}

      <SubmitButton
        className="btn btn-primary btn-lg w-full"
        pendingLabel={isSeller ? "Submitting Application…" : "Creating Account…"}
      >
        <UserPlus size={17} aria-hidden="true" />
        {isSeller ? "Submit Artisan Application" : "Create Buyer Account"}
      </SubmitButton>

      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"}
          className="link"
        >
          Sign In
        </Link>
      </p>
    </form>
  );
}
