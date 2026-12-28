"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

interface SubmitButtonProps {
  children: ReactNode;
  /** Label shown while the action runs. Always ends with an ellipsis. */
  pendingLabel: string;
  className?: string;
  disabled?: boolean;
}

/** Submit button that stays enabled until the request starts, then shows a spinner. */
export function SubmitButton({
  children,
  pendingLabel,
  className = "btn btn-primary",
  disabled = false,
}: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending || disabled}>
      {pending && (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      )}
      <span>{pending ? pendingLabel : children}</span>
    </button>
  );
}
