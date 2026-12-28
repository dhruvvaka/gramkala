"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "../auth";
import { addReview } from "../orders";
import { fail, field, succeed, type ActionState } from "./state";

export async function submitReviewAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await getCurrentUser();
  if (!user || user.role !== "buyer") {
    return fail("Please sign in as a buyer to review a product.");
  }

  const orderItemId = Number(field(formData, "orderItemId"));
  const rating = Number(field(formData, "rating"));
  const body = field(formData, "body");
  if (!Number.isInteger(orderItemId) || orderItemId <= 0) {
    return fail("That purchase could not be found.");
  }

  const result = addReview({
    buyerId: user.id,
    orderItemId,
    rating,
    body,
  });
  if (!result.ok) return fail(result.error);

  revalidatePath("/", "layout");
  return succeed(result.message);
}
