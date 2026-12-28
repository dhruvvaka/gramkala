import { all, get } from "./db";
import { mapSellerRow } from "./auth";
import type {
  ArtisanCardData,
  Category,
  Product,
  ProductCardData,
  ProductDetail,
  Review,
  Seller,
} from "./types";
import type { ProductSort } from "./constants";

const PRODUCT_SELECT = `
  p.id, p.seller_id AS sellerId, p.category_id AS categoryId, p.title, p.slug, p.description,
  p.price_paise AS pricePaise, p.mrp_paise AS mrpPaise, p.stock, p.image_url AS imageUrl,
  p.status, p.created_at AS createdAt, p.updated_at AS updatedAt,
  c.name AS categoryName, c.slug AS categorySlug, c.emoji AS categoryEmoji,
  s.shop_name AS shopName, s.slug AS sellerSlug, s.state AS sellerState, s.craft_type AS sellerCraft,
  (SELECT ROUND(AVG(r.rating), 1) FROM reviews r WHERE r.product_id = p.id) AS ratingAvg,
  (SELECT COUNT(*) FROM reviews r WHERE r.product_id = p.id) AS ratingCount
`;

const PUBLIC_PRODUCT_FROM = `
  FROM products p
  JOIN categories c ON c.id = p.category_id
  JOIN sellers s ON s.id = p.seller_id
`;

const PUBLIC_PRODUCT_WHERE = `p.status = 'approved' AND s.verification_status = 'approved'`;

function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function normalizeProductRow(row: ProductCardData): ProductCardData {
  return {
    ...row,
    ratingAvg: row.ratingAvg === null ? null : Number(row.ratingAvg),
    ratingCount: Number(row.ratingCount),
  };
}

export function listCategories(): Category[] {
  return all<Category>(
    `SELECT c.id, c.name, c.slug, c.emoji, c.description, c.image_url AS imageUrl,
            c.sort_order AS sortOrder,
            (SELECT COUNT(*)
               FROM products p
               JOIN sellers s ON s.id = p.seller_id
              WHERE p.category_id = c.id
                AND p.status = 'approved'
                AND s.verification_status = 'approved') AS productCount
       FROM categories c
      ORDER BY c.sort_order ASC, c.id ASC`,
  );
}

export interface ProductFilters {
  q?: string;
  category?: string;
  sort?: ProductSort;
  limit?: number;
  sellerId?: number;
}

export function listProducts(filters: ProductFilters = {}): ProductCardData[] {
  const where: string[] = [PUBLIC_PRODUCT_WHERE];
  const params: Array<string | number> = [];

  const q = filters.q?.trim();
  if (q) {
    const like = `%${escapeLike(q)}%`;
    where.push(`(
      p.title LIKE ? ESCAPE '\\'
      OR p.description LIKE ? ESCAPE '\\'
      OR s.shop_name LIKE ? ESCAPE '\\'
      OR s.craft_type LIKE ? ESCAPE '\\'
      OR c.name LIKE ? ESCAPE '\\'
    )`);
    params.push(like, like, like, like, like);
  }
  if (filters.category) {
    where.push("c.slug = ?");
    params.push(filters.category);
  }
  if (filters.sellerId) {
    where.push("p.seller_id = ?");
    params.push(filters.sellerId);
  }

  let orderBy = "p.created_at DESC, p.id DESC";
  if (filters.sort === "price-asc") orderBy = "p.price_paise ASC, p.id DESC";
  if (filters.sort === "price-desc") orderBy = "p.price_paise DESC, p.id DESC";
  if (filters.sort === "rating") {
    orderBy = "ratingAvg IS NULL ASC, ratingAvg DESC, ratingCount DESC, p.created_at DESC";
  }

  const limit = Math.min(Math.max(Math.trunc(filters.limit ?? 60), 1), 100);
  const rows = all<ProductCardData>(
    `SELECT ${PRODUCT_SELECT}
     ${PUBLIC_PRODUCT_FROM}
     WHERE ${where.join(" AND ")}
     ORDER BY ${orderBy}
     LIMIT ${limit}`,
    ...params,
  );
  return rows.map(normalizeProductRow);
}

export function getProductBySlug(slug: string): ProductDetail | null {
  const product = get<ProductCardData>(
    `SELECT ${PRODUCT_SELECT}
     ${PUBLIC_PRODUCT_FROM}
     WHERE p.slug = ? AND ${PUBLIC_PRODUCT_WHERE}`,
    slug,
  );
  if (!product) return null;

  const sellerRow = get<Parameters<typeof mapSellerRow>[0]>(
    "SELECT * FROM sellers WHERE id = ?",
    product.sellerId,
  );
  const category = get<Category>(
    `SELECT id, name, slug, emoji, description, image_url AS imageUrl, sort_order AS sortOrder
       FROM categories WHERE id = ?`,
    product.categoryId,
  );
  if (!sellerRow || !category) return null;

  const reviews = listProductReviews(product.id);
  return {
    ...normalizeProductRow(product),
    seller: mapSellerRow(sellerRow),
    category,
    reviews,
  };
}

export function listProductReviews(productId: number): Review[] {
  return all<Review>(
    `SELECT r.id, r.order_item_id AS orderItemId, r.product_id AS productId, r.buyer_id AS buyerId,
            r.rating, r.body, r.created_at AS createdAt, u.name AS buyerName
       FROM reviews r
       JOIN users u ON u.id = r.buyer_id
      WHERE r.product_id = ?
      ORDER BY r.created_at DESC, r.id DESC`,
    productId,
  );
}

export function listRelatedProducts(product: ProductCardData, limit = 4): ProductCardData[] {
  const rows = all<ProductCardData>(
    `SELECT ${PRODUCT_SELECT}
     ${PUBLIC_PRODUCT_FROM}
     WHERE ${PUBLIC_PRODUCT_WHERE} AND c.id = ? AND p.id <> ?
     ORDER BY ratingAvg IS NULL ASC, ratingAvg DESC, p.created_at DESC
     LIMIT ${Math.min(Math.max(limit, 1), 12)}`,
    product.categoryId,
    product.id,
  );
  return rows.map(normalizeProductRow);
}

type ArtisanRow = Parameters<typeof mapSellerRow>[0] & {
  productCount: number;
  ratingAvg: number | null;
  ratingCount: number;
};

function mapArtisanRow(row: ArtisanRow): ArtisanCardData {
  return {
    ...mapSellerRow(row),
    productCount: Number(row.productCount),
    ratingAvg: row.ratingAvg === null ? null : Number(row.ratingAvg),
    ratingCount: Number(row.ratingCount),
  };
}

const ARTISAN_SELECT = `
  s.*,
  (SELECT COUNT(*) FROM products p WHERE p.seller_id = s.id AND p.status = 'approved') AS productCount,
  (SELECT ROUND(AVG(r.rating), 1)
     FROM reviews r JOIN products p ON p.id = r.product_id
    WHERE p.seller_id = s.id) AS ratingAvg,
  (SELECT COUNT(*)
     FROM reviews r JOIN products p ON p.id = r.product_id
    WHERE p.seller_id = s.id) AS ratingCount
`;

export function listArtisans(): ArtisanCardData[] {
  return all<ArtisanRow>(
    `SELECT ${ARTISAN_SELECT}
       FROM sellers s
      WHERE s.verification_status = 'approved'
      ORDER BY s.verified_at ASC, s.id ASC`,
  ).map(mapArtisanRow);
}

export function getArtisanBySlug(slug: string): ArtisanCardData | null {
  const row = get<ArtisanRow>(
    `SELECT ${ARTISAN_SELECT}
       FROM sellers s
      WHERE s.slug = ? AND s.verification_status = 'approved'`,
    slug,
  );
  return row ? mapArtisanRow(row) : null;
}

export function listArtisanProducts(sellerId: number): ProductCardData[] {
  const rows = all<ProductCardData>(
    `SELECT ${PRODUCT_SELECT}
     ${PUBLIC_PRODUCT_FROM}
     WHERE ${PUBLIC_PRODUCT_WHERE} AND p.seller_id = ?
     ORDER BY p.created_at DESC, p.id DESC`,
    sellerId,
  );
  return rows.map(normalizeProductRow);
}

export function getHomeStats(): {
  artisanCount: number;
  productCount: number;
  stateCount: number;
  craftCount: number;
} {
  const row = get<{
    artisanCount: number;
    productCount: number;
    stateCount: number;
    craftCount: number;
  }>(
    `SELECT
       (SELECT COUNT(*) FROM sellers WHERE verification_status = 'approved') AS artisanCount,
       (SELECT COUNT(*) FROM products p JOIN sellers s ON s.id = p.seller_id
         WHERE p.status = 'approved' AND s.verification_status = 'approved') AS productCount,
       (SELECT COUNT(DISTINCT state) FROM sellers WHERE verification_status = 'approved') AS stateCount,
       (SELECT COUNT(DISTINCT craft_type) FROM sellers WHERE verification_status = 'approved') AS craftCount`,
  );
  return (
    row ?? {
      artisanCount: 0,
      productCount: 0,
      stateCount: 0,
      craftCount: 0,
    }
  );
}

export function getSellerPublicById(sellerId: number): Seller | null {
  const row = get<Parameters<typeof mapSellerRow>[0]>("SELECT * FROM sellers WHERE id = ?", sellerId);
  return row ? mapSellerRow(row) : null;
}

export type { Product };
