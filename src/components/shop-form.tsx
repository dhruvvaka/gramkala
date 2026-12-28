"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
import { updateShopAction } from "@/lib/actions/seller-actions";
import { initialActionState } from "@/lib/actions/state";
import { SELLER_STATES } from "@/lib/constants";
import type { Seller } from "@/lib/types";
import { Alert } from "./alert";
import { ImageUploader } from "./image-uploader";
import { SubmitButton } from "./submit-button";

export function ShopForm({ seller }: { seller: Seller }) {
  const [state, formAction] = useActionState(updateShopAction, initialActionState);
  const states = SELLER_STATES.includes(seller.state) ? SELLER_STATES : [seller.state, ...SELLER_STATES];

  return (
    <form action={formAction} className="space-y-6" autoComplete="off">
      <div aria-live="polite" className="empty:hidden">
        {state.error ? <Alert tone="error">{state.error}</Alert> : null}
        {state.ok && state.message ? <Alert tone="success">{state.message}</Alert> : null}
      </div>

      <section className="card p-5 sm:p-6" aria-labelledby="shop-details-heading">
        <h2 id="shop-details-heading" className="font-display text-xl font-semibold text-ink">
          Shop Details
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="shop-name" className="label">
              Shop Name
            </label>
            <input
              id="shop-name"
              name="shopName"
              type="text"
              required
              minLength={2}
              maxLength={80}
              defaultValue={seller.shopName}
              autoComplete="organization"
              className="field"
            />
          </div>
          <div>
            <label htmlFor="shop-craft" className="label">
              What Do You Make?
            </label>
            <input
              id="shop-craft"
              name="craftType"
              type="text"
              required
              minLength={2}
              maxLength={60}
              defaultValue={seller.craftType}
              placeholder="e.g. Handloom Weaving, Pottery…"
              autoComplete="off"
              className="field"
            />
          </div>
          <div>
            <label htmlFor="shop-village" className="label">
              Village / Town <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="shop-village"
              name="village"
              type="text"
              maxLength={80}
              defaultValue={seller.village ?? ""}
              autoComplete="address-level3"
              className="field"
            />
          </div>
          <div>
            <label htmlFor="shop-district" className="label">
              District <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="shop-district"
              name="district"
              type="text"
              maxLength={80}
              defaultValue={seller.district ?? ""}
              autoComplete="address-level2"
              className="field"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="shop-state" className="label">
              State
            </label>
            <select
              id="shop-state"
              name="state"
              required
              defaultValue={seller.state}
              autoComplete="address-level1"
              className="field"
            >
              {states.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section className="card p-5 sm:p-6" aria-labelledby="shop-story-heading">
        <h2 id="shop-story-heading" className="font-display text-xl font-semibold text-ink">
          Your Story
        </h2>
        <div className="mt-4">
          <label htmlFor="shop-story" className="label">
            Tell Buyers About Your Craft &amp; Journey
          </label>
          <textarea
            id="shop-story"
            name="story"
            required
            minLength={30}
            maxLength={1200}
            rows={6}
            defaultValue={seller.story}
            aria-describedby="shop-story-hint"
            className="field resize-y"
          />
          <p id="shop-story-hint" className="hint">
            30–1200 characters. This appears on your public artisan page and under your products.
          </p>
        </div>
      </section>

      <section className="card p-5 sm:p-6" aria-labelledby="shop-photo-heading">
        <h2 id="shop-photo-heading" className="font-display text-xl font-semibold text-ink">
          Shop Photo
        </h2>
        <p className="mt-1 text-sm text-muted">
          A warm photo of you at work helps buyers connect with the hands behind the craft.
        </p>
        <div className="mt-4">
          <ImageUploader
            name="photoData"
            initialImageUrl={seller.photoUrl}
            aspect="portrait"
            label="Photo for Your Shop Page"
            previewAlt={`${seller.shopName} shop photo`}
            hint="JPG, PNG or WebP. Uploads are resized to 1000px in your browser and saved when you click Save Shop Profile."
          />
        </div>
      </section>

      <SubmitButton className="btn btn-primary btn-lg" pendingLabel="Saving Shop Profile…">
        <Save size={17} aria-hidden="true" />
        Save Shop Profile
      </SubmitButton>
    </form>
  );
}
