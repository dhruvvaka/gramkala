"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { addToCart, removeCartItem, updateCartItem } from "../cart";
import { getCurrentUser, homeForRole } from "../auth";
import type { ActionState } from "./state";

export async function addToCartAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  const next = typeof formData.get("next") === "string" ? String(formData.get("next")) : "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(safeNext)}`);
  }
  if (user.role !== "buyer") {
    return {
      ok: false,
      message: "",
      error: "Only buyer accounts can add items to a cart. Sign in as a buyer to shop.",
    };
  }

  const productId = Number(formData.get("productId"));
  const quantity = Number(formData.get("quantity") ?? "1");
  const buyNow = formData.get("buyNow") === "1";
  if (!Number.isInteger(productId) || productId <= 0) {
    return { ok: false, message: "", error: "That product could not be found." };
  }
  if (!Number.isFinite(quantity) || quantity < 1 || quantity > 10) {
    return { ok: false, message: "", error: "Please choose a quantity between 1 and 10." };
  }

  const result = addToCart(user.id, productId, quantity);
  if (!result.ok) {
    return { ok: false, message: "", error: result.message };
  }

  revalidatePath("/", "layout");
  if (buyNow) redirect("/checkout");
  return { ok: true, message: result.message, error: "" };
}

export async function updateCartAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/cart");
  if (user.role !== "buyer") redirect(homeForRole(user.role));

  const productId = Number(formData.get("productId"));
  const quantity = Number(formData.get("quantity"));
  if (!Number.isInteger(productId) || productId <= 0 || !Number.isFinite(quantity)) {
    redirect("/cart?error=Invalid+cart+update.");
  }

  const result = updateCartItem(user.id, productId, quantity);
  revalidatePath("/", "layout");
  if (!result.ok) {
    redirect(`/cart?error=${encodeURIComponent(result.message)}`);
  }
  redirect("/cart");
}

export async function removeCartAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/cart");
  if (user.role !== "buyer") redirect(homeForRole(user.role));

  const productId = Number(formData.get("productId"));
  if (Number.isInteger(productId) && productId > 0) {
    removeCartItem(user.id, productId);
  }
  revalidatePath("/", "layout");
  redirect("/cart?removed=1");
}
