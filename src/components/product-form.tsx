"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Info, Save } from "lucide-react";
import { saveProductAction } from "@/lib/actions/seller-actions";
import { initialActionState } from "@/lib/actions/state";
import type { SellerProductRow } from "@/lib/seller";
import { Alert } from "./alert";
import { ImageUploader } from "./image-uploader";
import { SubmitButton } from "./submit-button";

interface ProductFormProps {
  categories: Array<{ id: number; name: string; emoji: string }>;
  product?: SellerProductRow;
}

function paiseToInput(paise: number | null): string {
  if (paise === null) return "";
  return (paise / 100).toFixed(2).replace(/\.00$/, "");
}

export function ProductForm({ categories, product }: ProductFormProps) {
  const [state, formAction] = useActionState(saveProductAction, initialActionState);
  const editing = Boolean(product);
  const willResubmit = product?.status === "rejected";

  return (
    <form action={formAction} className="space-y-6" autoComplete="off">
      {product ? <input type="hidden" name="productId" value={product.id} /> : null}

      <div aria-live="polite" className="empty:hidden">
        {state.error ? <Alert tone="error">{state.error}</Alert> : null}
      </div>

      {willResubmit ? (
        <Alert tone="info">
          This product was rejected earlier. Saving your changes sends it back to the admin team for review.
        </Alert>
      ) : !editing ? (
        <Alert tone="info">
          New products are reviewed by our admin team before they appear in the catalog. You can keep editing
          while you wait.
        </Alert>
      ) : null}

      <section className="card p-5 sm:p-6" aria-labelledby="product-basics-heading">
        <h2 id="product-basics-heading" className="font-display text-xl font-semibold text-ink">
          The Basics
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="product-title" className="label">
              Product Title
            </label>
            <input
              id="product-title"
              name="title"
              type="text"
              required
              minLength={3}
              maxLength={100}
              defaultValue={product?.title ?? ""}
              placeholder="e.g. Handwoven Sambalpuri Ikat Cotton Saree"
              aria-describedby="product-title-hint"
              className="field"
            />
            <p id="product-title-hint" className="hint">
              Be specific about the craft, material and colour. 3–100 characters.
            </p>
          </div>

          <div>
            <label htmlFor="product-category" className="label">
              Craft Category
            </label>
            <select
              id="product-category"
              name="categoryId"
              required
              defaultValue={product ? String(product.categoryId) : ""}
              className="field"
            >
              <option value="" disabled>
                Choose a category…
              </option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.emoji} {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="product-stock" className="label">
              Pieces in Stock
            </label>
            <input
              id="product-stock"
              name="stock"
              type="number"
              required
              min={0}
              max={9999}
              step={1}
              inputMode="numeric"
              defaultValue={product ? String(product.stock) : "1"}
              className="field"
            />
            <p className="hint">Set to 0 to show it as sold out without hiding the listing.</p>
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-6" aria-labelledby="product-price-heading">
        <h2 id="product-price-heading" className="font-display text-xl font-semibold text-ink">
          Price in Rupees
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="product-price" className="label">
              Selling Price (₹)
            </label>
            <input
              id="product-price"
              name="price"
              type="text"
              required
              inputMode="decimal"
              defaultValue={product ? paiseToInput(product.pricePaise) : ""}
              placeholder="899"
              pattern="\d+(\.\d{1,2})?"
              title="Enter rupees, e.g. 899 or 899.50"
              className="field"
            />
          </div>
          <div>
            <label htmlFor="product-mrp" className="label">
              MRP <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="product-mrp"
              name="mrp"
              type="text"
              inputMode="decimal"
              defaultValue={product ? paiseToInput(product.mrpPaise) : ""}
              placeholder="1199"
              pattern="\d+(\.\d{1,2})?"
              title="Enter rupees, e.g. 1199 or 1199.50"
              aria-describedby="product-mrp-hint"
              className="field"
            />
            <p id="product-mrp-hint" className="hint">
              Must be equal to or higher than the selling price. Leave blank if there is no discount.
            </p>
          </div>
        </div>
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-parchment/80 px-3.5 py-3 text-xs leading-relaxed text-ink-soft">
          <Info size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-forest" />
          GramKala keeps a flat 10% commission on each piece sold. You receive the remaining 90% as your earnings;
          shipping is shown separately and never taken from your item price.
        </p>
      </section>

      <section className="card p-5 sm:p-6" aria-labelledby="product-photo-heading">
        <h2 id="product-photo-heading" className="font-display text-xl font-semibold text-ink">
          Product Photo
        </h2>
        <div className="mt-4">
          <ImageUploader
            name="imageData"
            existingFieldName="existingImageUrl"
            initialImageUrl={product?.imageUrl ?? null}
            required
            aspect="product"
            label="Photo of This Piece"
            previewAlt={product?.title ?? "Product photo preview"}
            hint="A clear, well-lit portrait photo works best. JPG, PNG or WebP; photos are resized to 1000px in your browser."
          />
        </div>
      </section>

      <section className="card p-5 sm:p-6" aria-labelledby="product-story-heading">
        <h2 id="product-story-heading" className="font-display text-xl font-semibold text-ink">
          Description
        </h2>
        <div className="mt-4">
          <label htmlFor="product-description" className="label">
            Tell Buyers About This Piece
          </label>
          <textarea
            id="product-description"
            name="description"
            required
            minLength={20}
            maxLength={2000}
            rows={6}
            defaultValue={product?.description ?? ""}
            placeholder="What is it made of? How was it made? How big is it? What makes it special?"
            aria-describedby="product-description-hint"
            className="field resize-y"
          />
          <p id="product-description-hint" className="hint">
            20–2000 characters. Mention materials, size, care instructions and the story behind the craft.
          </p>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton className="btn btn-primary btn-lg" pendingLabel="Saving Product…">
          <Save size={17} aria-hidden="true" />
          {editing ? "Save Changes" : "Submit for Review"}
        </SubmitButton>
        <Link href="/seller/products" className="btn btn-soft btn-lg">
          Cancel
        </Link>
      </div>
    </form>
  );
}
