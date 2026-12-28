"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

interface ConfirmSubmitProps {
  /** Initial button label, e.g. "Archive". */
  label: string;
  /** Explicit confirmation label, e.g. "Yes, archive product". */
  confirmLabel: string;
  /** Label of the button that backs out. */
  cancelLabel?: string;
  pendingLabel: string;
  className?: string;
  confirmClassName?: string;
  icon?: ReactNode;
}

/**
 * Two-step inline confirmation for destructive actions. The second click submits
 * the surrounding form, so it works without JavaScript dialogs and keeps focus
 * on the confirmation button for keyboard users.
 */
export function ConfirmSubmit({
  label,
  confirmLabel,
  cancelLabel = "Keep it",
  pendingLabel,
  className = "btn btn-danger btn-sm",
  confirmClassName = "btn btn-danger btn-sm",
  icon,
}: ConfirmSubmitProps) {
  const [armed, setArmed] = useState(false);
  const confirmRef = useRef<HTMLButtonElement>(null);
  const { pending } = useFormStatus();

  useEffect(() => {
    if (armed) confirmRef.current?.focus();
  }, [armed]);

  if (!armed) {
    return (
      <button type="button" className={className} onClick={() => setArmed(true)}>
        {icon}
        {label}
      </button>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2" role="group" aria-label="Confirm this action">
      <button ref={confirmRef} type="submit" className={confirmClassName} disabled={pending}>
        {pending && (
          <span
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
            aria-hidden="true"
          />
        )}
        {pending ? pendingLabel : confirmLabel}
      </button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setArmed(false)} disabled={pending}>
        {cancelLabel}
      </button>
    </span>
  );
}
