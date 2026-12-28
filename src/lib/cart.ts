import { all, get, run, transaction } from "./db";
import { calcShippingPaise } from "./format";
import type { CartItemData, CartSummary } from "./types";

export function getCartItems(userId: number): CartItemData[] {
  return all<CartItemData>(
    `SELECT p.id AS productId, ci.quantity, p.title, p.slug, p.image_url AS imageUrl,
            p.price_paise AS pricePaise, p.stock, p.status,
            s.id AS sellerId, s.shop_name AS shopName, s.slug AS sellerSlug, s.state AS sellerState
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       JOIN sellers s ON s.id = p.seller_id
      WHERE ci.user_id = ?
      ORDER BY s.shop_name ASC, ci.added_at ASC`,
    userId,
  );
}

export function getCartCount(userId: number): number {
  const row = get<{ count: number }>(
    "SELECT COALESCE(SUM(quantity), 0) AS count FROM cart_items WHERE user_id = ?",
    userId,
  );
  return Number(row?.count ?? 0);
}

export function getCartSummary(userId: number): CartSummary {
  const items = getCartItems(userId);
  const groupMap = new Map<number, CartSummary["sellerGroups"][number]>();

  for (const item of items) {
    let group = groupMap.get(item.sellerId);
    if (!group) {
      group = {
        sellerId: item.sellerId,
        shopName: item.shopName,
        sellerSlug: item.sellerSlug,
        items: [],
        subtotalPaise: 0,
        shippingFeePaise: 0,
      };
      groupMap.set(item.sellerId, group);
    }
    group.items.push(item);
    group.subtotalPaise += item.pricePaise * item.quantity;
  }

  const sellerGroups = [...groupMap.values()];
  for (const group of sellerGroups) {
    group.shippingFeePaise = calcShippingPaise(group.subtotalPaise);
  }

  const subtotalPaise = sellerGroups.reduce((sum, group) => sum + group.subtotalPaise, 0);
  const shippingTotalPaise = sellerGroups.reduce((sum, group) => sum + group.shippingFeePaise, 0);
  const hasIssues = items.some(
    (item) => item.status !== "approved" || item.stock <= 0 || item.quantity > item.stock,
  );

  return {
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotalPaise,
    shippingTotalPaise,
    totalPaise: subtotalPaise + shippingTotalPaise,
    sellerGroups,
    hasIssues,
  };
}

export interface CartMutationResult {
  ok: boolean;
  message: string;
}

export function addToCart(userId: number, productId: number, quantity = 1): CartMutationResult {
  const qty = Math.max(1, Math.trunc(quantity));
  return transaction(() => {
    const product = get<{
      id: number;
      title: string;
      stock: number;
      status: string;
      seller_status: string;
      shop_name: string;
    }>(
      `SELECT p.id, p.title, p.stock, p.status, s.verification_status AS seller_status, s.shop_name
         FROM products p JOIN sellers s ON s.id = p.seller_id
        WHERE p.id = ?`,
      productId,
    );
    if (!product || product.status !== "approved" || product.seller_status !== "approved") {
      return { ok: false, message: "This product is no longer available." };
    }
    if (product.stock <= 0) {
      return { ok: false, message: "This product is currently out of stock." };
    }

    const existing = get<{ quantity: number }>(
      "SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?",
      userId,
      productId,
    );
    const desired = (existing?.quantity ?? 0) + qty;
    const finalQty = Math.min(desired, product.stock);
    if (existing && finalQty === existing.quantity) {
      return {
        ok: false,
        message: `Only ${product.stock} left in stock — your cart already has the maximum available.`,
      };
    }

    run(
      `INSERT INTO cart_items (user_id, product_id, quantity, added_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, product_id) DO UPDATE SET quantity = excluded.quantity`,
      userId,
      productId,
      finalQty,
      new Date().toISOString(),
    );

    const capped = finalQty < desired;
    return {
      ok: true,
      message: capped
        ? `Added available stock (${finalQty}) of “${product.title}” to your cart.`
        : `“${product.title}” was added to your cart.`,
    };
  });
}

export function updateCartItem(
  userId: number,
  productId: number,
  quantity: number,
): CartMutationResult {
  const qty = Math.trunc(quantity);
  if (qty <= 0) {
    run("DELETE FROM cart_items WHERE user_id = ? AND product_id = ?", userId, productId);
    return { ok: true, message: "Item removed from your cart." };
  }

  const product = get<{ stock: number; status: string; title: string }>(
    "SELECT stock, status, title FROM products WHERE id = ?",
    productId,
  );
  if (!product) {
    run("DELETE FROM cart_items WHERE user_id = ? AND product_id = ?", userId, productId);
    return { ok: false, message: "That product is no longer available." };
  }
  if (product.status !== "approved") {
    return { ok: false, message: "This product is no longer available for purchase." };
  }
  if (qty > product.stock) {
    run(
      "UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?",
      Math.max(product.stock, 0),
      userId,
      productId,
    );
    return { ok: false, message: `Only ${product.stock} available in stock.` };
  }
  run(
    "UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?",
    qty,
    userId,
    productId,
  );
  return { ok: true, message: "Cart updated." };
}

export function removeCartItem(userId: number, productId: number): void {
  run("DELETE FROM cart_items WHERE user_id = ? AND product_id = ?", userId, productId);
}

export function clearCart(userId: number): void {
  run("DELETE FROM cart_items WHERE user_id = ?", userId);
}
