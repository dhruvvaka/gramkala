"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "../auth";
import {
  createCategory,
  setProductStatus,
  setSellerVerification,
} from "../admin";
import { fail, field, firstIssue, succeed, type ActionState } from "./state";

async function isAdmin(): Promise<boolean> {
  const user = await getCurrentUser();
  return Boolean(user && user.role === "admin");
}

export async function verifySellerAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/login?next=/admin/sellers");
  const sellerId = Number(field(formData, "sellerId"));
  const decision = field(formData, "decision");
  if (!Number.isInteger(sellerId) || (decision !== "approve" && decision !== "reject")) {
    redirect("/admin/sellers?error=Invalid+verification+request.");
  }
  const result = setSellerVerification(sellerId, decision === "approve" ? "approved" : "rejected");
  revalidatePath("/", "layout");
  redirect(
    `/admin/sellers?${result.ok ? `notice=${encodeURIComponent(result.message)}` : `error=${encodeURIComponent(result.error)}`}`,
  );
}

export async function setProductStatusAction(formData: FormData): Promise<void> {
  if (!(await isAdmin())) redirect("/login?next=/admin/products");
  const productId = Number(field(formData, "productId"));
  const status = field(formData, "status");
  const returnToRaw = field(formData, "returnTo");
  const returnTo = returnToRaw.startsWith("/admin") ? returnToRaw.split("?")[0] : "/admin/products";

  if (
    !Number.isInteger(productId) ||
    (status !== "approved" && status !== "rejected" && status !== "archived")
  ) {
    redirect(`${returnTo}?error=Invalid+product+moderation+request.`);
  }
  const result = setProductStatus(productId, status);
  revalidatePath("/", "layout");
  redirect(
    `${returnTo}?${result.ok ? `notice=${encodeURIComponent(result.message)}` : `error=${encodeURIComponent(result.error)}`}`,
  );
}

const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters.").max(50),
  emoji: z.string().trim().max(8, "Use a single emoji.").optional(),
  description: z
    .string()
    .trim()
    .min(5, "Add a short description for buyers.")
    .max(200, "Description is too long."),
});

export async function createCategoryAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (!(await isAdmin())) return fail("Only admins can add categories.");
  const parsed = categorySchema.safeParse({
    name: field(formData, "name"),
    emoji: field(formData, "emoji"),
    description: field(formData, "description"),
  });
  if (!parsed.success) return fail(firstIssue(parsed.error));

  const result = createCategory({
    name: parsed.data.name,
    emoji: parsed.data.emoji || "🧶",
    description: parsed.data.description,
  });
  if (!result.ok) return fail(result.error);
  revalidatePath("/", "layout");
  return succeed(result.message);
}
