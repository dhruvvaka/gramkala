"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getCurrentUser } from "../auth";
import { get } from "../db";
import {
  archiveProduct,
  createProduct,
  updateProduct,
  updateShop,
} from "../seller";
import { updateSubOrderStatus } from "../orders";
import { isValidImageValue, rupeesToPaise } from "../validation";
import { fail, field, firstIssue, succeed, type ActionState } from "./state";

interface ApprovedSeller {
  sellerId: number;
}

async function getApprovedSeller(): Promise<ApprovedSeller | null> {
  const user = await getCurrentUser();
  if (!user || user.role !== "seller" || !user.seller) return null;
  if (user.seller.verificationStatus !== "approved") return null;
  return { sellerId: user.seller.id };
}

const productSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(100, "Title is too long."),
  categoryId: z.coerce.number().int().positive("Please choose a category."),
  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters — tell buyers what makes it special.")
    .max(2000, "Description is too long."),
  price: z.string().trim().min(1, "Please enter a price."),
  mrp: z.string().trim().optional(),
  stock: z.coerce
    .number()
    .int("Stock must be a whole number.")
    .min(0, "Stock can't be negative.")
    .max(9999, "Stock looks too high."),
});

export async function saveProductAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const seller = await getApprovedSeller();
  if (!seller) {
    return fail("Only verified artisans can manage products. Please wait for admin approval.");
  }

  const parsed = productSchema.safeParse({
    title: field(formData, "title"),
    categoryId: field(formData, "categoryId"),
    description: field(formData, "description"),
    price: field(formData, "price"),
    mrp: field(formData, "mrp"),
    stock: field(formData, "stock"),
  });
  if (!parsed.success) return fail(firstIssue(parsed.error));

  const pricePaise = rupeesToPaise(parsed.data.price);
  if (pricePaise === null) {
    return fail("Enter a valid price in rupees, e.g. 899 or 899.50.");
  }
  let mrpPaise: number | null = null;
  if (parsed.data.mrp) {
    mrpPaise = rupeesToPaise(parsed.data.mrp);
    if (mrpPaise === null) return fail("Enter a valid MRP in rupees, or leave it blank.");
    if (mrpPaise < pricePaise) return fail("MRP cannot be lower than the selling price.");
  }

  const category = get<{ id: number }>("SELECT id FROM categories WHERE id = ?", parsed.data.categoryId);
  if (!category) return fail("Please choose a valid category.");

  const imageData = field(formData, "imageData");
  const existingImageUrl = field(formData, "existingImageUrl");
  const imageUrl = imageData || existingImageUrl;
  if (!isValidImageValue(imageUrl)) {
    return fail("Please add a product photo (JPG, PNG or WebP, up to 5 MB).");
  }
  if (imageData && !isValidImageValue(imageData)) {
    return fail("That photo is too large. Please choose a smaller image and try again.");
  }

  const input = {
    title: parsed.data.title,
    categoryId: parsed.data.categoryId,
    description: parsed.data.description,
    pricePaise,
    mrpPaise,
    stock: parsed.data.stock,
    imageUrl,
  };

  const productIdRaw = field(formData, "productId");
  if (productIdRaw) {
    const productId = Number(productIdRaw);
    if (!Number.isInteger(productId) || productId <= 0) return fail("That product could not be found.");
    const result = updateProduct(seller.sellerId, productId, input);
    if (!result.ok) return fail(result.error);
    revalidatePath("/", "layout");
    redirect("/seller/products?notice=Product+updated.");
  }

  createProduct(seller.sellerId, input);
  revalidatePath("/", "layout");
  redirect("/seller/products?notice=Product+submitted+for+admin+review.");
}

export async function archiveProductAction(formData: FormData): Promise<void> {
  const seller = await getApprovedSeller();
  if (!seller) redirect("/login?next=/seller");
  const productId = Number(field(formData, "productId"));
  if (!Number.isInteger(productId) || productId <= 0) {
    redirect("/seller/products?error=Product+not+found.");
  }
  const result = archiveProduct(seller.sellerId, productId);
  revalidatePath("/", "layout");
  redirect(
    `/seller/products?${result.ok ? `notice=${encodeURIComponent(result.message)}` : `error=${encodeURIComponent(result.error)}`}`,
  );
}

export async function updateOrderStatusAction(formData: FormData): Promise<void> {
  const seller = await getApprovedSeller();
  if (!seller) redirect("/login?next=/seller/orders");
  const subOrderId = Number(field(formData, "subOrderId"));
  const action = field(formData, "action");
  if (!Number.isInteger(subOrderId) || (action !== "advance" && action !== "cancel")) {
    redirect("/seller/orders?error=Invalid+order+action.");
  }
  const result = updateSubOrderStatus(seller.sellerId, subOrderId, action);
  revalidatePath("/", "layout");
  redirect(
    `/seller/orders?${result.ok ? `notice=${encodeURIComponent(result.message)}` : `error=${encodeURIComponent(result.error)}`}#sub-${subOrderId}`,
  );
}

const shopSchema = z.object({
  shopName: z.string().trim().min(2, "Please enter a shop name.").max(80, "Shop name is too long."),
  craftType: z.string().trim().min(2, "Please tell buyers what you make.").max(60),
  village: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  state: z.string().trim().min(2, "Please choose your state.").max(60),
  story: z
    .string()
    .trim()
    .min(30, "Your story must be at least 30 characters.")
    .max(1200, "Please keep your story under 1200 characters."),
});

export async function updateShopAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const seller = await getApprovedSeller();
  if (!seller) return fail("Only verified artisans can update their shop profile.");

  const parsed = shopSchema.safeParse({
    shopName: field(formData, "shopName"),
    craftType: field(formData, "craftType"),
    village: field(formData, "village"),
    district: field(formData, "district"),
    state: field(formData, "state"),
    story: field(formData, "story"),
  });
  if (!parsed.success) return fail(firstIssue(parsed.error));

  const photoData = field(formData, "photoData");
  if (photoData && !isValidImageValue(photoData)) {
    return fail("That photo is too large or in an unsupported format.");
  }

  const result = updateShop(seller.sellerId, {
    shopName: parsed.data.shopName,
    craftType: parsed.data.craftType,
    village: parsed.data.village ?? "",
    district: parsed.data.district ?? "",
    state: parsed.data.state,
    story: parsed.data.story,
    photoUrl: photoData || null,
  });
  if (!result.ok) return fail(result.error);

  revalidatePath("/", "layout");
  return succeed(result.message);
}
