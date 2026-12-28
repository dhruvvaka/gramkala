"use client";

import { useActionState, useEffect, useRef } from "react";
import { Plus } from "lucide-react";
import { createCategoryAction } from "@/lib/actions/admin-actions";
import { initialActionState } from "@/lib/actions/state";
import { Alert } from "./alert";
import { SubmitButton } from "./submit-button";

export function CategoryForm() {
  const [state, formAction] = useActionState(createCategoryAction, initialActionState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4" autoComplete="off">
      <div aria-live="polite" className="empty:hidden">
        {state.error ? <Alert tone="error">{state.error}</Alert> : null}
        {state.ok && state.message ? <Alert tone="success">{state.message}</Alert> : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-[1fr_110px]">
        <div>
          <label htmlFor="category-name" className="label">
            Category Name
          </label>
          <input
            id="category-name"
            name="name"
            type="text"
            required
            minLength={2}
            maxLength={50}
            placeholder="e.g. Bamboo &amp; Cane Craft"
            className="field"
          />
        </div>
        <div>
          <label htmlFor="category-emoji" className="label">
            Emoji <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="category-emoji"
            name="emoji"
            type="text"
            maxLength={8}
            placeholder="🧶"
            className="field"
          />
        </div>
      </div>

      <div>
        <label htmlFor="category-description" className="label">
          Short Description
        </label>
        <textarea
          id="category-description"
          name="description"
          required
          minLength={5}
          maxLength={200}
          rows={2}
          placeholder="One or two lines buyers will see at the top of this category page."
          className="field resize-y"
        />
      </div>

      <SubmitButton className="btn btn-primary" pendingLabel="Adding Category…">
        <Plus size={16} aria-hidden="true" />
        Add Category
      </SubmitButton>
    </form>
  );
}
