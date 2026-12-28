"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { loginAction } from "@/lib/actions/auth-actions";
import { initialActionState } from "@/lib/actions/state";
import { Alert } from "./alert";
import { SubmitButton } from "./submit-button";

export function LoginForm({ nextPath }: { nextPath: string | null }) {
  const [state, formAction] = useActionState(loginAction, initialActionState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="mt-7 space-y-5">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

      <div aria-live="polite" className="empty:hidden">
        {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      </div>

      <div>
        <label htmlFor="login-email" className="label">
          Email Address
        </label>
        <input
          id="login-email"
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

      <div>
        <label htmlFor="login-password" className="label">
          Password
        </label>
        <div className="relative">
          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            placeholder="Enter your password…"
            className="field pr-24"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-2 inline-flex -translate-y-1/2 cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold text-ink-soft transition-colors duration-150 hover:bg-parchment hover:text-ink"
          >
            {showPassword ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
      </div>

      <SubmitButton className="btn btn-primary btn-lg w-full" pendingLabel="Signing In…">
        <LogIn size={17} aria-hidden="true" />
        Sign In
      </SubmitButton>
    </form>
  );
}
