"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Minus, Plus, ShoppingBag } from "lucide-react";
import { addToCartAction } from "@/lib/actions/cart-actions";
import { initialActionState } from "@/lib/actions/state";
import { Alert } from "./alert";
import { SubmitButton } from "./submit-button";

interface AddToCartFormProps {
  productId: number;
  stock: number;
  nextPath: string;
}

export function AddToCartForm({ productId, stock, nextPath }: AddToCartFormProps) {
  const [state, formAction] = useActionState(addToCartAction, initialActionState);
  const [quantity, setQuantity] = useState(1);
  const max = Math.min(Math.max(stock, 1), 10);
  const soldOut = stock <= 0;

  if (soldOut) {
    return (
      <div className="mt-6 space-y-3">
        <button type="button" className="btn btn-outline btn-lg w-full" disabled>
          Sold Out
        </button>
        <p className="text-sm text-muted">
          This piece is out of stock right now. Handmade batches are small — check back soon or browse{" "}
          <Link href="/products" className="link">
            other handmade pieces
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-6 space-y-3">
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="next" value={nextPath} />
      <input type="hidden" name="quantity" value={quantity} />

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center rounded-full border border-ink/15 bg-white">
          <button
            type="button"
            aria-label="Decrease quantity"
            title="Decrease quantity"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            disabled={quantity <= 1}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-ink transition-colors duration-150 hover:bg-parchment disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus size={16} aria-hidden="true" />
          </button>
          <output className="w-8 text-center text-sm font-bold text-ink tabular-nums" aria-live="polite">
            <span className="sr-only">Quantity: </span>
            {quantity}
          </output>
          <button
            type="button"
            aria-label="Increase quantity"
            title="Increase quantity"
            onClick={() => setQuantity((value) => Math.min(max, value + 1))}
            disabled={quantity >= max}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-ink transition-colors duration-150 hover:bg-parchment disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} aria-hidden="true" />
          </button>
        </div>

        <SubmitButton className="btn btn-primary btn-lg min-w-44 flex-1" pendingLabel="Adding to Cart…">
          <ShoppingBag size={18} aria-hidden="true" />
          Add to Cart
        </SubmitButton>
      </div>

      <button type="submit" name="buyNow" value="1" className="btn btn-outline btn-lg w-full">
        Buy Now
      </button>

      <div aria-live="polite" className="empty:hidden">
        {state.error ? <Alert tone="error">{state.error}</Alert> : null}
        {state.ok && state.message ? (
          <Alert tone="success">
            <span>{state.message}</span>{" "}
            <Link href="/cart" className="link">
              View cart
            </Link>
          </Alert>
        ) : null}
      </div>
    </form>
  );
}
