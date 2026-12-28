import { all, get, insertRow, run } from "./db";
import { slugify } from "./format";
import type {
  AdminStats,
  Category,
  ProductStatus,
  Seller,
  VerificationStatus,
} from "./types";
import type { SellerProductRow } from "./seller";

export function getAdminStats(): AdminStats {
  const gmv = get<{ gmvPaise: number; commissionPaise: number }>(
    `SELECT COALESCE(SUM(subtotal_paise + shipping_fee_paise), 0) AS gmvPaise,
            COALESCE(SUM(commission_paise), 0) AS commissionPaise
       FROM sub_orders WHERE status <> 'cancelled'`,
  );
  const counts = get<{
    orderCount: number;
    buyerCount: number;
    approvedSellerCount: number;
    pendingSellerCount: number;
    pendingProductCount: number;
    productCount: number;
  }>(
    `SELECT
       (SELECT COUNT(*) FROM orders) AS orderCount,
       (SELECT COUNT(*) FROM users WHERE role = 'buyer') AS buyerCount,
       (SELECT COUNT(*) FROM sellers WHERE verification_status = 'approved') AS approvedSellerCount,
       (SELECT COUNT(*) FROM sellers WHERE verification_status = 'pending') AS pendingSellerCount,
       (SELECT COUNT(*) FROM products WHERE status = 'pending') AS pendingProductCount,
       (SELECT COUNT(*) FROM products WHERE status <> 'archived') AS productCount`,
  );
  return {
    gmvPaise: Number(gmv?.gmvPaise ?? 0),
    commissionPaise: Number(gmv?.commissionPaise ?? 0),
    orderCount: Number(counts?.orderCount ?? 0),
    buyerCount: Number(counts?.buyerCount ?? 0),
    approvedSellerCount: Number(counts?.approvedSellerCount ?? 0),
    pendingSellerCount: Number(counts?.pendingSellerCount ?? 0),
    pendingProductCount: Number(counts?.pendingProductCount ?? 0),
    productCount: Number(counts?.productCount ?? 0),
  };
}

export interface AdminSellerRow {
  seller: Seller;
  userName: string;
  userEmail: string;
  productCount: number;
  subOrderCount: number;
  grossSalesPaise: number;
}

export function listAdminSellers(): AdminSellerRow[] {
  interface Row {
    id: number;
    user_id: number;
    shop_name: string;
    slug: string;
    craft_type: string;
    village: string | null;
    district: string | null;
    state: string;
    story: string;
    photo_url: string | null;
    cover_url: string | null;
    verification_status: VerificationStatus;
    verified_at: string | null;
    created_at: string;
    user_name: string;
    user_email: string;
    product_count: number;
    sub_order_count: number;
    gross_sales_paise: number;
  }
  const rows = all<Row>(
    `SELECT s.*, u.name AS user_name, u.email AS user_email,
            (SELECT COUNT(*) FROM products p WHERE p.seller_id = s.id AND p.status <> 'archived') AS product_count,
            (SELECT COUNT(*) FROM sub_orders so WHERE so.seller_id = s.id) AS sub_order_count,
            (SELECT COALESCE(SUM(so.subtotal_paise), 0) FROM sub_orders so
              WHERE so.seller_id = s.id AND so.status <> 'cancelled') AS gross_sales_paise
       FROM sellers s
       JOIN users u ON u.id = s.user_id
      ORDER BY CASE s.verification_status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
               s.created_at DESC`,
  );
  return rows.map((row) => ({
    seller: {
      id: row.id,
      userId: row.user_id,
      shopName: row.shop_name,
      slug: row.slug,
      craftType: row.craft_type,
      village: row.village,
      district: row.district,
      state: row.state,
      story: row.story,
      photoUrl: row.photo_url,
      coverUrl: row.cover_url,
      verificationStatus: row.verification_status,
      verifiedAt: row.verified_at,
      createdAt: row.created_at,
    },
    userName: row.user_name,
    userEmail: row.user_email,
    productCount: Number(row.product_count),
    subOrderCount: Number(row.sub_order_count),
    grossSalesPaise: Number(row.gross_sales_paise),
  }));
}

export type AdminActionResult = { ok: true; message: string } | { ok: false; error: string };

export function setSellerVerification(
  sellerId: number,
  status: Extract<VerificationStatus, "approved" | "rejected">,
): AdminActionResult {
  const seller = get<{ id: number; shop_name: string }>(
    "SELECT id, shop_name FROM sellers WHERE id = ?",
    sellerId,
  );
  if (!seller) return { ok: false, error: "Artisan application not found." };
  const now = new Date().toISOString();
  run(
    "UPDATE sellers SET verification_status = ?, verified_at = ? WHERE id = ?",
    status,
    status === "approved" ? now : null,
    sellerId,
  );
  return {
    ok: true,
    message:
      status === "approved"
        ? `${seller.shop_name} is now a verified artisan.`
        : `${seller.shop_name}'s application was rejected.`,
  };
}

export interface AdminProductRow extends SellerProductRow {
  shopName: string;
  sellerSlug: string;
  sellerState: string;
}

export function listAdminProducts(status?: ProductStatus | "all"): AdminProductRow[] {
  const filter = status && status !== "all" ? status : null;
  return all<AdminProductRow>(
    `SELECT p.id, p.seller_id AS sellerId, p.category_id AS categoryId, p.title, p.slug, p.description,
            p.price_paise AS pricePaise, p.mrp_paise AS mrpPaise, p.stock, p.image_url AS imageUrl,
            p.status, p.created_at AS createdAt, p.updated_at AS updatedAt,
            c.name AS categoryName, c.emoji AS categoryEmoji,
            s.shop_name AS shopName, s.slug AS sellerSlug, s.state AS sellerState
       FROM products p
       JOIN categories c ON c.id = p.category_id
       JOIN sellers s ON s.id = p.seller_id
      WHERE p.status <> 'archived' ${filter ? "AND p.status = ?" : ""}
      ORDER BY CASE p.status WHEN 'pending' THEN 0 WHEN 'rejected' THEN 1 WHEN 'approved' THEN 2 ELSE 3 END,
               p.created_at DESC, p.id DESC`,
    ...(filter ? [filter] : []),
  );
}

export function setProductStatus(
  productId: number,
  status: Extract<ProductStatus, "approved" | "rejected" | "archived">,
): AdminActionResult {
  const product = get<{ id: number; title: string }>("SELECT id, title FROM products WHERE id = ?", productId);
  if (!product) return { ok: false, error: "Product not found." };
  const now = new Date().toISOString();
  run("UPDATE products SET status = ?, updated_at = ? WHERE id = ?", status, now, productId);

  if (status === "approved") {
    const seller = get<{ verification_status: string }>(
      `SELECT s.verification_status FROM sellers s JOIN products p ON p.seller_id = s.id WHERE p.id = ?`,
      productId,
    );
    if (seller?.verification_status !== "approved") {
      run("UPDATE products SET status = 'pending' WHERE id = ?", productId);
      return { ok: false, error: "Verify the artisan before approving their products." };
    }
  }

  const messages: Record<typeof status, string> = {
    approved: `“${product.title}” is now live in the catalog.`,
    rejected: `“${product.title}” was rejected. The artisan can edit and resubmit it.`,
    archived: `“${product.title}” was archived.`,
  };
  return { ok: true, message: messages[status] };
}

export function listAllCategories(): Category[] {
  return all<Category>(
    `SELECT c.id, c.name, c.slug, c.emoji, c.description, c.image_url AS imageUrl,
            c.sort_order AS sortOrder,
            (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status = 'approved') AS productCount
       FROM categories c
      ORDER BY c.sort_order ASC, c.id ASC`,
  );
}

export function createCategory(input: {
  name: string;
  emoji: string;
  description: string;
}): AdminActionResult {
  const name = input.name.trim();
  if (name.length < 2) return { ok: false, error: "Category name must be at least 2 characters." };
  const base = slugify(name) || "category";
  let slug = base;
  let counter = 2;
  while (get<{ id: number }>("SELECT id FROM categories WHERE slug = ? OR name = ?", slug, name)) {
    if (get<{ id: number }>("SELECT id FROM categories WHERE name = ?", name)) {
      return { ok: false, error: "A category with that name already exists." };
    }
    slug = `${base}-${counter}`;
    counter += 1;
  }
  const max = get<{ maxOrder: number }>("SELECT COALESCE(MAX(sort_order), 0) AS maxOrder FROM categories");
  insertRow("categories", {
    name,
    slug,
    emoji: input.emoji.trim() || "🧶",
    description: input.description.trim(),
    image_url: null,
    sort_order: Number(max?.maxOrder ?? 0) + 1,
  });
  return { ok: true, message: `Category “${name}” added. Products can now be listed under it.` };
}
