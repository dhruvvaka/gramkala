"use client";

import { useActionState, useState } from "react";
import { Star } from "lucide-react";
import { submitReviewAction } from "@/lib/actions/review-actions";
import { initialActionState } from "@/lib/actions/state";
import { Alert } from "./alert";
import { SubmitButton } from "./submit-button";

interface ReviewFormProps {
  orderItemId: number;
  productTitle: string;
}

export function ReviewForm({ orderItemId, productTitle }: ReviewFormProps) {
  const [state, formAction] = useActionState(submitReviewAction, initialActionState);
  const [rating, setRating] = useState(5);

  return (
    <form
      action={formAction}
      aria-label={`Review ${productTitle}`}
      className="mt-4 rounded-2xl border border-line bg-parchment/50 p-4"
    >
      <input type="hidden" name="orderItemId" value={orderItemId} />
      <input type="hidden" name="rating" value={rating} />

      <fieldset>
        <legend className="text-sm font-semibold text-ink">Rate this piece</legend>
        <div className="mt-2 flex flex-wrap items-center gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <label
              key={value}
              className="cursor-pointer rounded-full p-1 transition-colors duration-150 hover:bg-mustard-soft has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-terracotta"
            >
              <input
                type="radio"
                name={`rating-${orderItemId}`}
                value={value}
                checked={rating === value}
                onChange={() => setRating(value)}
                className="sr-only"
              />
              <Star
                size={24}
                aria-hidden="true"
                className={
                  value <= rating
                    ? "fill-mustard text-mustard"
                    : "fill-transparent text-ink/25"
                }
              />
              <span className="sr-only">
                {value} {value === 1 ? "star" : "stars"} out of 5
              </span>
            </label>
          ))}
          <span className="ml-2 text-sm font-semibold text-ink tabular-nums" aria-live="polite">
            {rating} / 5
          </span>
        </div>
      </fieldset>

      <div className="mt-3">
        <label htmlFor={`review-body-${orderItemId}`} className="label">
          Your Review
        </label>
        <textarea
          id={`review-body-${orderItemId}`}
          name="body"
          required
          minLength={3}
          maxLength={1000}
          rows={3}
          autoComplete="off"
          placeholder="What did you love? How does it feel in person?"
          className="field resize-y"
        />
      </div>

      <div aria-live="polite" className="mt-3 empty:hidden">
        {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <SubmitButton className="btn btn-forest btn-sm" pendingLabel="Posting Review…">
          Post Review
        </SubmitButton>
        <p className="text-xs text-muted">Your name appears as first name and initial only.</p>
      </div>
    </form>
  );
}
