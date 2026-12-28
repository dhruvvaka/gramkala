"use client";

import { useActionState } from "react";
import { MapPin } from "lucide-react";
import { addAddressAction } from "@/lib/actions/checkout-actions";
import { initialActionState } from "@/lib/actions/state";
import { Alert } from "./alert";
import { SubmitButton } from "./submit-button";

export function AddressForm({ isFirstAddress }: { isFirstAddress: boolean }) {
  const [state, formAction] = useActionState(addAddressAction, initialActionState);

  return (
    <form action={formAction} className="space-y-5" autoComplete="on">
      <div aria-live="polite" className="empty:hidden">
        {state.error ? <Alert tone="error">{state.error}</Alert> : null}
        {state.ok && state.message ? <Alert tone="success">{state.message}</Alert> : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="address-label" className="label">
            Address Label <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="address-label"
            name="label"
            type="text"
            placeholder="Home, Work, Hostel…"
            autoComplete="off"
            maxLength={30}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="address-full-name" className="label">
            Full Name
          </label>
          <input
            id="address-full-name"
            name="fullName"
            type="text"
            required
            autoComplete="name"
            maxLength={80}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="address-phone" className="label">
            Mobile Number
          </label>
          <input
            id="address-phone"
            name="phone"
            type="tel"
            required
            inputMode="numeric"
            autoComplete="tel"
            placeholder="9876543210"
            maxLength={14}
            className="field"
          />
          <p className="hint">10-digit Indian mobile number. We share it only with the delivery partner.</p>
        </div>
        <div>
          <label htmlFor="address-pincode" className="label">
            PIN Code
          </label>
          <input
            id="address-pincode"
            name="pincode"
            type="text"
            required
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="411045"
            maxLength={6}
            pattern="[0-9]{6}"
            title="Enter a 6-digit PIN code"
            className="field"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="address-line1" className="label">
            House No. &amp; Street
          </label>
          <input
            id="address-line1"
            name="line1"
            type="text"
            required
            autoComplete="address-line1"
            placeholder="Flat 302, Lotus Residency"
            maxLength={160}
            className="field"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="address-line2" className="label">
            Area / Landmark <span className="font-normal text-muted">(optional)</span>
          </label>
          <input
            id="address-line2"
            name="line2"
            type="text"
            autoComplete="address-line2"
            placeholder="Baner Road"
            maxLength={160}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="address-city" className="label">
            City / Town
          </label>
          <input
            id="address-city"
            name="city"
            type="text"
            required
            autoComplete="address-level2"
            maxLength={80}
            className="field"
          />
        </div>
        <div>
          <label htmlFor="address-state" className="label">
            State
          </label>
          <input
            id="address-state"
            name="state"
            type="text"
            required
            autoComplete="address-level1"
            maxLength={80}
            className="field"
          />
        </div>
      </div>

      {!isFirstAddress ? (
        <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-[#fffdf8] p-3.5 text-sm">
          <input
            type="checkbox"
            name="isDefault"
            defaultChecked
            className="mt-0.5 h-4 w-4 accent-[#b4532a]"
          />
          <span>
            <span className="block font-semibold text-ink">Make this my default address</span>
            <span className="block text-muted">We’ll select it first next time you check out.</span>
          </span>
        </label>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton className="btn btn-forest" pendingLabel="Saving Address…">
          <MapPin size={16} aria-hidden="true" />
          Save Address
        </SubmitButton>
        <p className="text-xs text-muted">Saved addresses appear in step 1 below.</p>
      </div>
    </form>
  );
}
