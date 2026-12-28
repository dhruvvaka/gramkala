import { all, get, insertRow, run } from "./db";
import { slugify } from "./format";
import type { ProductStatus, SellerStats } from "./types";

export interface SellerProductRow {
  id: number;
  sellerId: number;
  categoryId: number;
  title: string;
  slug: string;
  description: string;
  pricePaise: number;
  mrpPaise: number | null;
  stock: number;
  imageUrl: string;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
  categoryName: string;
  categoryEmoji: string;
}

const SELLER_PRODUCT_SELECT = `
  SELECT p.id, p.seller_id AS sellerId, p.category_id AS categoryId, p.title, p.slug, p.description,
         p.price_paise AS pricePaise, p.mrp_paise AS mrpPaise, p.stock, p.image_url AS imageUrl,
         p.status, p.created_at AS createdAt, p.updated_at AS updatedAt,
         c.name AS categoryName, c.emoji AS categoryEmoji
    FROM products p
    JOIN categories c ON c.id = p.category_id
`;

export function listSellerProducts(sellerId: number): SellerProductRow[] {
  return all<SellerProductRow>(
    `${SELLER_PRODUCT_SELECT}
      WHERE p.seller_id = ? AND p.status <> 'archived'
      ORDER BY CASE p.status WHEN 'pending' THEN 0 WHEN 'rejected' THEN 1 ELSE 2 END,
               p.created_at DESC, p.id DESC`,
    sellerId,
  );
}

export function getSellerProduct(sellerId: number, productId: number): SellerProductRow | null {
  return (
    get<SellerProductRow>(
      `${SELLER_PRODUCT_SELECT} WHERE p.seller_id = ? AND p.id = ? AND p.status <> 'archived'`,
      sellerId,
      productId,
    ) ?? null
  );
}

export function getSellerStats(sellerId: number): SellerStats {
  const products = get<{ productCount: number; liveProductCount: number }>(
    `SELECT COUNT(*) AS productCount,
            COALESCE(SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END), 0) AS liveProductCount
       FROM products WHERE seller_id = ? AND status <> 'archived'`,
    sellerId,
  );
  const orders = get<{ ordersCount: number; pendingCount: number }>(
    `SELECT COUNT(*) AS ordersCount,
            COALESCE(SUM(CASE WHEN status NOT IN ('delivered', 'cancelled') THEN 1 ELSE 0 END), 0) AS pendingCount
       FROM sub_orders WHERE seller_id = ?`,
    sellerId,
  );
  const money = get<{ grossSalesPaise: number; commissionPaise: number; netEarningsPaise: number }>(
    `SELECT COALESCE(SUM(subtotal_paise), 0) AS grossSalesPaise,
            COALESCE(SUM(commission_paise), 0) AS commissionPaise,
            COALESCE(SUM(seller_earning_paise), 0) AS netEarningsPaise
       FROM sub_orders WHERE seller_id = ? AND status <> 'cancelled'`,
    sellerId,
  );
  return {
    productCount: Number(products?.productCount ?? 0),
    liveProductCount: Number(products?.liveProductCount ?? 0),
    ordersCount: Number(orders?.ordersCount ?? 0),
    pendingCount: Number(orders?.pendingCount ?? 0),
    grossSalesPaise: Number(money?.grossSalesPaise ?? 0),
    commissionPaise: Number(money?.commissionPaise ?? 0),
    netEarningsPaise: Number(money?.netEarningsPaise ?? 0),
  };
}

export interface ProductInput {
  title: string;
  categoryId: number;
  description: string;
  pricePaise: number;
  mrpPaise: number | null;
  stock: number;
  imageUrl: string;
}

function uniqueProductSlug(title: string): string {
  const base = slugify(title) || "handmade-product";
  let candidate = base;
  let counter = 2;
  while (get<{ id: number }>("SELECT id FROM products WHERE slug = ?", candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

export function createProduct(sellerId: number, input: ProductInput): number {
  const now = new Date().toISOString();
  return insertRow("products", {
    seller_id: sellerId,
    category_id: input.categoryId,
    title: input.title,
    slug: uniqueProductSlug(input.title),
    description: input.description,
    price_paise: input.pricePaise,
    mrp_paise: input.mrpPaise,
    stock: input.stock,
    image_url: input.imageUrl,
    status: "pending",
    created_at: now,
    updated_at: now,
  });
}

export type ProductMutationResult = { ok: true; message: string } | { ok: false; error: string };

export function updateProduct(
  sellerId: number,
  productId: number,
  input: ProductInput,
): ProductMutationResult {
  const existing = get<{ id: number; status: ProductStatus }>(
    "SELECT id, status FROM products WHERE id = ? AND seller_id = ? AND status <> 'archived'",
    productId,
    sellerId,
  );
  if (!existing) return { ok: false, error: "That product could not be found in your shop." };

  const nextStatus: ProductStatus =
    existing.status === "rejected" || existing.status === "archived" ? "pending" : existing.status;
  if (existing.status === "archived") {
    return { ok: false, error: "Archived products can't be edited. Contact the admin if you need help." };
  }

  run(
    `UPDATE products
        SET category_id = ?, title = ?, description = ?, price_paise = ?, mrp_paise = ?,
            stock = ?, image_url = ?, status = ?, updated_at = ?
      WHERE id = ? AND seller_id = ?`,
    input.categoryId,
    input.title,
    input.description,
    input.pricePaise,
    input.mrpPaise,
    input.stock,
    input.imageUrl,
    nextStatus,
    new Date().toISOString(),
    productId,
    sellerId,
  );
  return {
    ok: true,
    message:
      nextStatus === "pending"
        ? "Product updated and sent for admin review."
        : "Product updated.",
  };
}

export function archiveProduct(sellerId: number, productId: number): ProductMutationResult {
  const result = run(
    "UPDATE products SET status = 'archived', updated_at = ? WHERE id = ? AND seller_id = ? AND status <> 'archived'",
    new Date().toISOString(),
    productId,
    sellerId,
  );
  if (result.changes !== 1) {
    return { ok: false, error: "That product could not be found in your shop." };
  }
  return { ok: true, message: "Product archived and removed from your listings." };
}

export interface ShopInput {
  shopName: string;
  craftType: string;
  village: string;
  district: string;
  state: string;
  story: string;
  photoUrl: string | null;
}

export function updateShop(sellerId: number, input: ShopInput): ProductMutationResult {
  const result = run(
    `UPDATE sellers
        SET shop_name = ?, craft_type = ?, village = ?, district = ?, state = ?, story = ?,
            photo_url = COALESCE(?, photo_url)
      WHERE id = ?`,
    input.shopName,
    input.craftType,
    input.village || null,
    input.district || null,
    input.state,
    input.story,
    input.photoUrl,
    sellerId,
  );
  if (result.changes !== 1) return { ok: false, error: "We couldn't update your shop profile." };
  return { ok: true, message: "Shop profile saved." };
}
