"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createSession,
  destroySession,
  homeForRole,
  loginWithCredentials,
} from "../auth";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "../constants";
import { get, insertRow, transaction } from "../db";
import { slugify } from "../format";
import { hashPassword } from "../password";
import type { Role } from "../types";
import { fail, field, firstIssue, safeNextPath, type ActionState } from "./state";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Please enter your password."),
});

function resolvePostLoginPath(next: string | null, role: Role): string {
  if (!next) return homeForRole(role);
  if (next.startsWith("/admin") && role !== "admin") return homeForRole(role);
  if (next.startsWith("/seller") && role !== "seller") return homeForRole(role);
  return next;
}

export async function loginAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: field(formData, "email"),
    password: field(formData, "password"),
  });
  if (!parsed.success) return fail(firstIssue(parsed.error));

  const result = await loginWithCredentials(parsed.data.email, parsed.data.password);
  if (!result.ok) return fail(result.error);

  redirect(resolvePostLoginPath(safeNextPath(formData.get("next")), result.role));
}

/** One-click sign-in for seeded demo accounts. Only accepts the demo emails. */
export async function demoLoginAction(formData: FormData): Promise<void> {
  const email = field(formData, "email").trim().toLowerCase();
  const account = DEMO_ACCOUNTS.find((item) => item.email === email);
  if (!account) redirect("/login?error=demo-unavailable");

  const result = await loginWithCredentials(account.email, DEMO_PASSWORD);
  if (!result.ok) redirect("/login?error=demo-unavailable");
  redirect(resolvePostLoginPath(safeNextPath(formData.get("next")), result.role));
}

const signupBaseSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name.").max(80, "Name is too long."),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters.").max(100),
  role: z.enum(["buyer", "seller"]),
});

const artisanSchema = z.object({
  shopName: z
    .string()
    .trim()
    .min(2, "Please enter a shop name.")
    .max(80, "Shop name is too long."),
  craftType: z
    .string()
    .trim()
    .min(2, "Please tell us what you make.")
    .max(60, "Craft type is too long."),
  state: z.string().trim().min(2, "Please choose your state.").max(60),
  village: z.string().trim().max(80).optional(),
  story: z
    .string()
    .trim()
    .min(30, "Tell buyers a little about yourself — at least 30 characters.")
    .max(1200, "Please keep your story under 1200 characters."),
});

function uniqueShopSlug(shopName: string): string {
  const base = slugify(shopName) || "artisan-shop";
  let slug = base;
  let counter = 2;
  while (get<{ id: number }>("SELECT id FROM sellers WHERE slug = ?", slug)) {
    slug = `${base}-${counter}`;
    counter += 1;
  }
  return slug;
}

export async function signupAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const base = signupBaseSchema.safeParse({
    name: field(formData, "name"),
    email: field(formData, "email").toLowerCase(),
    password: field(formData, "password"),
    role: field(formData, "role") || "buyer",
  });
  if (!base.success) return fail(firstIssue(base.error));

  let artisan: z.infer<typeof artisanSchema> | null = null;
  if (base.data.role === "seller") {
    const parsedArtisan = artisanSchema.safeParse({
      shopName: field(formData, "shopName"),
      craftType: field(formData, "craftType"),
      state: field(formData, "state"),
      village: field(formData, "village"),
      story: field(formData, "story"),
    });
    if (!parsedArtisan.success) return fail(firstIssue(parsedArtisan.error));
    artisan = parsedArtisan.data;
  }

  const existing = get<{ id: number }>("SELECT id FROM users WHERE email = ?", base.data.email);
  if (existing) {
    return fail("An account with this email already exists. Try signing in instead.");
  }

  const now = new Date().toISOString();
  let userId: number;
  try {
    userId = transaction(() => {
      const newUserId = insertRow("users", {
        name: base.data.name,
        email: base.data.email,
        password_hash: hashPassword(base.data.password),
        role: base.data.role,
        created_at: now,
      });
      if (base.data.role === "seller" && artisan) {
        insertRow("sellers", {
          user_id: newUserId,
          shop_name: artisan.shopName,
          slug: uniqueShopSlug(artisan.shopName),
          craft_type: artisan.craftType,
          village: artisan.village || null,
          district: null,
          state: artisan.state,
          story: artisan.story,
          photo_url: null,
          cover_url: null,
          verification_status: "pending",
          verified_at: null,
          created_at: now,
        });
      }
      return newUserId;
    });
  } catch {
    return fail("We couldn't create your account. Please try again.");
  }

  await createSession(userId);
  revalidatePath("/", "layout");
  redirect(base.data.role === "seller" ? "/seller?welcome=1" : "/");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  revalidatePath("/", "layout");
  redirect("/");
}
