"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "../auth";
import { createAddress, placeOrder } from "../orders";
import { normalizePhone } from "../validation";
import { fail, field, firstIssue, succeed, type ActionState } from "./state";

const addressSchema = z.object({
  label: z.string().trim().max(30, "Label is too long.").optional(),
  fullName: z.string().trim().min(2, "Please enter the full name.").max(80),
  phone: z
    .string()
    .trim()
    .transform(normalizePhone)
    .refine((value) => /^[6-9]\d{9}$/.test(value), "Enter a valid 10-digit Indian mobile number."),
  line1: z.string().trim().min(5, "Please enter the house / street address.").max(160),
  line2: z.string().trim().max(160).optional(),
  city: z.string().trim().min(2, "Please enter the city or town.").max(80),
  state: z.string().trim().min(2, "Please enter the state.").max(80),
  pincode: z
    .string()
    .trim()
    .refine((value) => /^\d{6}$/.test(value), "Enter a valid 6-digit PIN code."),
  isDefault: z.boolean().optional(),
});

export async function addAddressAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "buyer") {
    return fail("Please sign in as a buyer to save an address.");
  }

  const parsed = addressSchema.safeParse({
    label: field(formData, "label"),
    fullName: field(formData, "fullName"),
    phone: field(formData, "phone"),
    line1: field(formData, "line1"),
    line2: field(formData, "line2"),
    city: field(formData, "city"),
    state: field(formData, "state"),
    pincode: field(formData, "pincode"),
    isDefault: formData.get("isDefault") === "on",
  });
  if (!parsed.success) return fail(firstIssue(parsed.error));

  createAddress(user.id, {
    label: parsed.data.label || "Home",
    fullName: parsed.data.fullName,
    phone: parsed.data.phone,
    line1: parsed.data.line1,
    line2: parsed.data.line2,
    city: parsed.data.city,
    state: parsed.data.state,
    pincode: parsed.data.pincode,
    isDefault: parsed.data.isDefault,
  });
  revalidatePath("/checkout");
  revalidatePath("/account/orders");
  return succeed("Address saved. It is selected for this order.");
}

const placeOrderSchema = z.object({
  addressId: z.coerce.number().int().positive("Please choose a delivery address."),
  paymentMethod: z.enum(["cod", "demo_upi"], {
    message: "Please choose a payment method.",
  }),
});

export async function placeOrderAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/checkout");
  if (user.role !== "buyer") {
    return fail("Only buyer accounts can place orders.");
  }

  const parsed = placeOrderSchema.safeParse({
    addressId: field(formData, "addressId"),
    paymentMethod: field(formData, "paymentMethod"),
  });
  if (!parsed.success) return fail(firstIssue(parsed.error));

  const result = placeOrder({
    buyerId: user.id,
    addressId: parsed.data.addressId,
    paymentMethod: parsed.data.paymentMethod,
  });
  if (!result.ok) return fail(result.error);

  revalidatePath("/", "layout");
  redirect(`/account/orders/${result.orderId}?placed=1`);
}
