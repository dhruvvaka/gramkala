import { all, get, insertRow, run, transaction } from "./db";
import {
  NEXT_SUB_ORDER_STATUS,
  SUB_ORDER_STATUS_LABELS,
} from "./constants";
import { calcCommissionPaise, calcShippingPaise, displayOrderStatus } from "./format";
import type {
  Address,
  OrderData,
  OrderDisplayStatus,
  OrderItemData,
  PaymentMethod,
  PaymentStatus,
  Review,
  SubOrderData,
  SubOrderStatus,
} from "./types";

// ---------------------------------------------------------------------------
// Addresses
// ---------------------------------------------------------------------------

interface AddressRow {
  id: number;
  user_id: number;
  label: string;
  full_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  is_default: number;
}

function mapAddress(row: AddressRow): Address {
  return {
    id: row.id,
    userId: row.user_id,
    label: row.label,
    fullName: row.full_name,
    phone: row.phone,
    line1: row.line1,
    line2: row.line2,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    isDefault: Boolean(row.is_default),
  };
}

export function listAddresses(userId: number): Address[] {
  return all<AddressRow>(
    "SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC",
    userId,
  ).map(mapAddress);
}

export function getOwnedAddress(userId: number, addressId: number): Address | null {
  const row = get<AddressRow>("SELECT * FROM addresses WHERE id = ? AND user_id = ?", addressId, userId);
  return row ? mapAddress(row) : null;
}

export interface NewAddressInput {
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export function createAddress(userId: number, input: NewAddressInput): number {
  return transaction(() => {
    const existingCount = get<{ count: number }>(
      "SELECT COUNT(*) AS count FROM addresses WHERE user_id = ?",
      userId,
    );
    const makeDefault = Boolean(input.isDefault) || Number(existingCount?.count ?? 0) === 0;
    if (makeDefault) {
      run("UPDATE addresses SET is_default = 0 WHERE user_id = ?", userId);
    }
    return insertRow("addresses", {
      user_id: userId,
      label: input.label.trim() || "Home",
      full_name: input.fullName.trim(),
      phone: input.phone.trim(),
      line1: input.line1.trim(),
      line2: input.line2?.trim() || null,
      city: input.city.trim(),
      state: input.state.trim(),
      pincode: input.pincode.trim(),
      is_default: makeDefault ? 1 : 0,
    });
  });
}

// ---------------------------------------------------------------------------
// Order hydration
// ---------------------------------------------------------------------------

interface OrderRow {
  id: number;
  orderNumber: string;
  buyerId: number;
  buyerName: string;
  buyerEmail: string;
  subtotalPaise: number;
  shippingTotalPaise: number;
  totalPaise: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  addressJson: string;
  createdAt: string;
}

interface SubOrderRow {
  id: number;
  orderId: number;
  sellerId: number;
  shopName: string;
  shopSlug: string;
  craftType: string;
  status: SubOrderStatus;
  subtotalPaise: number;
  shippingFeePaise: number;
  commissionPaise: number;
  sellerEarningPaise: number;
  createdAt: string;
  updatedAt: string;
}

interface OrderItemRow {
  id: number;
  subOrderId: number;
  productId: number;
  productSlug: string;
  titleSnapshot: string;
  imageSnapshot: string;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

const ORDER_SELECT = `
  SELECT o.id, o.order_number AS orderNumber, o.buyer_id AS buyerId,
         u.name AS buyerName, u.email AS buyerEmail,
         o.subtotal_paise AS subtotalPaise, o.shipping_total_paise AS shippingTotalPaise,
         o.total_paise AS totalPaise, o.payment_method AS paymentMethod,
         o.payment_status AS paymentStatus, o.address_json AS addressJson,
         o.created_at AS createdAt
    FROM orders o
    JOIN users u ON u.id = o.buyer_id
`;

function getReviewsByItem(subOrderId: number): Map<number, Review> {
  const rows = all<Review>(
    `SELECT r.id, r.order_item_id AS orderItemId, r.product_id AS productId, r.buyer_id AS buyerId,
            r.rating, r.body, r.created_at AS createdAt, u.name AS buyerName
       FROM reviews r
       JOIN users u ON u.id = r.buyer_id
       JOIN order_items oi ON oi.id = r.order_item_id
      WHERE oi.sub_order_id = ?`,
    subOrderId,
  );
  return new Map(rows.map((row) => [row.orderItemId, row]));
}

function hydrateOrder(row: OrderRow): OrderData {
  const subOrderRows = all<SubOrderRow>(
    `SELECT so.id, so.order_id AS orderId, so.seller_id AS sellerId,
            s.shop_name AS shopName, s.slug AS shopSlug, s.craft_type AS craftType,
            so.status, so.subtotal_paise AS subtotalPaise, so.shipping_fee_paise AS shippingFeePaise,
            so.commission_paise AS commissionPaise, so.seller_earning_paise AS sellerEarningPaise,
            so.created_at AS createdAt, so.updated_at AS updatedAt
       FROM sub_orders so
       JOIN sellers s ON s.id = so.seller_id
      WHERE so.order_id = ?
      ORDER BY so.id ASC`,
    row.id,
  );

  const subOrders: SubOrderData[] = subOrderRows.map((subOrder) => {
    const reviewByItem = getReviewsByItem(subOrder.id);
    const items = all<OrderItemRow>(
      `SELECT oi.id, oi.sub_order_id AS subOrderId, oi.product_id AS productId,
              p.slug AS productSlug, oi.title_snapshot AS titleSnapshot, oi.image_snapshot AS imageSnapshot,
              oi.unit_price_paise AS unitPricePaise, oi.quantity, oi.line_total_paise AS lineTotalPaise
         FROM order_items oi
         JOIN products p ON p.id = oi.product_id
        WHERE oi.sub_order_id = ?
        ORDER BY oi.id ASC`,
      subOrder.id,
    ).map(
      (item): OrderItemData => ({
        ...item,
        review: reviewByItem.get(item.id) ?? null,
      }),
    );
    return { ...subOrder, items };
  });

  let address: OrderData["address"];
  try {
    address = JSON.parse(row.addressJson) as OrderData["address"];
  } catch {
    address = {
      label: "Address",
      fullName: row.buyerName,
      phone: "",
      line1: "",
      line2: null,
      city: "",
      state: "",
      pincode: "",
    };
  }

  return {
    id: row.id,
    orderNumber: row.orderNumber,
    buyerId: row.buyerId,
    buyerName: row.buyerName,
    buyerEmail: row.buyerEmail,
    subtotalPaise: row.subtotalPaise,
    shippingTotalPaise: row.shippingTotalPaise,
    totalPaise: row.totalPaise,
    paymentMethod: row.paymentMethod,
    paymentStatus: row.paymentStatus,
    address,
    createdAt: row.createdAt,
    displayStatus: displayOrderStatus(subOrders.map((subOrder) => subOrder.status)),
    subOrders,
  };
}

export function getOrderById(orderId: number): OrderData | null {
  const row = get<OrderRow>(`${ORDER_SELECT} WHERE o.id = ?`, orderId);
  return row ? hydrateOrder(row) : null;
}

export function getOrderForBuyer(orderId: number, buyerId: number): OrderData | null {
  const row = get<OrderRow>(`${ORDER_SELECT} WHERE o.id = ? AND o.buyer_id = ?`, orderId, buyerId);
  return row ? hydrateOrder(row) : null;
}

export function listOrdersForBuyer(buyerId: number): OrderData[] {
  return all<OrderRow>(`${ORDER_SELECT} WHERE o.buyer_id = ? ORDER BY o.created_at DESC, o.id DESC`, buyerId).map(
    hydrateOrder,
  );
}

export function listAllOrders(): OrderData[] {
  return all<OrderRow>(`${ORDER_SELECT} ORDER BY o.created_at DESC, o.id DESC`).map(hydrateOrder);
}

// ---------------------------------------------------------------------------
// Placing orders
// ---------------------------------------------------------------------------

export type PlaceOrderResult =
  | { ok: true; orderId: number; orderNumber: string; paymentMethod: PaymentMethod }
  | { ok: false; error: string };

interface CheckoutItemRow {
  productId: number;
  quantity: number;
  title: string;
  imageUrl: string;
  pricePaise: number;
  stock: number;
  productStatus: string;
  sellerVerified: string;
  sellerId: number;
}

function nextOrderNumber(): string {
  const year = new Date().getFullYear();
  const row = get<{ count: number }>("SELECT COUNT(*) AS count FROM orders");
  let sequence = 1001 + Number(row?.count ?? 0);
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const candidate = `GK-${year}-${sequence}`;
    const exists = get<{ id: number }>("SELECT id FROM orders WHERE order_number = ?", candidate);
    if (!exists) return candidate;
    sequence += 1;
  }
  return `GK-${year}-${Date.now().toString().slice(-6)}`;
}

export function placeOrder(input: {
  buyerId: number;
  addressId: number;
  paymentMethod: PaymentMethod;
}): PlaceOrderResult {
  try {
    return transaction((): PlaceOrderResult => {
      const address = getOwnedAddress(input.buyerId, input.addressId);
      if (!address) {
        return { ok: false, error: "Please choose a valid delivery address." };
      }

      const items = all<CheckoutItemRow>(
        `SELECT p.id AS productId, ci.quantity, p.title, p.image_url AS imageUrl,
                p.price_paise AS pricePaise, p.stock, p.status AS productStatus,
                s.verification_status AS sellerVerified, s.id AS sellerId
           FROM cart_items ci
           JOIN products p ON p.id = ci.product_id
           JOIN sellers s ON s.id = p.seller_id
          WHERE ci.user_id = ?
          ORDER BY s.id ASC, ci.added_at ASC`,
        input.buyerId,
      );
      if (items.length === 0) {
        return { ok: false, error: "Your cart is empty." };
      }
      for (const item of items) {
        if (item.productStatus !== "approved" || item.sellerVerified !== "approved") {
          return { ok: false, error: `“${item.title}” is no longer available. Please remove it from your cart.` };
        }
        if (item.quantity <= 0 || item.quantity > item.stock) {
          return {
            ok: false,
            error: `Only ${item.stock} of “${item.title}” ${item.stock === 1 ? "is" : "are"} available. Please update your cart.`,
          };
        }
      }

      const sellerGroups = new Map<number, CheckoutItemRow[]>();
      for (const item of items) {
        const group = sellerGroups.get(item.sellerId) ?? [];
        group.push(item);
        sellerGroups.set(item.sellerId, group);
      }

      let subtotalPaise = 0;
      let shippingTotalPaise = 0;
      const computedGroups = [...sellerGroups.entries()].map(([sellerId, groupItems]) => {
        const groupSubtotal = groupItems.reduce((sum, item) => sum + item.pricePaise * item.quantity, 0);
        const shippingFeePaise = calcShippingPaise(groupSubtotal);
        const commissionPaise = calcCommissionPaise(groupSubtotal);
        subtotalPaise += groupSubtotal;
        shippingTotalPaise += shippingFeePaise;
        return {
          sellerId,
          items: groupItems,
          subtotalPaise: groupSubtotal,
          shippingFeePaise,
          commissionPaise,
          sellerEarningPaise: groupSubtotal - commissionPaise,
        };
      });

      const now = new Date().toISOString();
      const orderNumber = nextOrderNumber();
      const addressSnapshot = {
        label: address.label,
        fullName: address.fullName,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2,
        city: address.city,
        state: address.state,
        pincode: address.pincode,
      };
      const paymentStatus: PaymentStatus = input.paymentMethod === "demo_upi" ? "paid" : "pending";

      const orderId = insertRow("orders", {
        order_number: orderNumber,
        buyer_id: input.buyerId,
        subtotal_paise: subtotalPaise,
        shipping_total_paise: shippingTotalPaise,
        total_paise: subtotalPaise + shippingTotalPaise,
        payment_method: input.paymentMethod,
        payment_status: paymentStatus,
        address_json: JSON.stringify(addressSnapshot),
        created_at: now,
      });

      for (const group of computedGroups) {
        const subOrderId = insertRow("sub_orders", {
          order_id: orderId,
          seller_id: group.sellerId,
          status: "pending",
          subtotal_paise: group.subtotalPaise,
          shipping_fee_paise: group.shippingFeePaise,
          commission_paise: group.commissionPaise,
          seller_earning_paise: group.sellerEarningPaise,
          created_at: now,
          updated_at: now,
        });
        for (const item of group.items) {
          insertRow("order_items", {
            sub_order_id: subOrderId,
            product_id: item.productId,
            title_snapshot: item.title,
            image_snapshot: item.imageUrl,
            unit_price_paise: item.pricePaise,
            quantity: item.quantity,
            line_total_paise: item.pricePaise * item.quantity,
          });
          const updated = run(
            "UPDATE products SET stock = stock - ?, updated_at = ? WHERE id = ? AND stock >= ?",
            item.quantity,
            now,
            item.productId,
            item.quantity,
          );
          if (updated.changes !== 1) {
            throw new Error(`Could not reserve stock for “${item.title}”.`);
          }
        }
      }

      run("DELETE FROM cart_items WHERE user_id = ?", input.buyerId);
      return { ok: true, orderId, orderNumber, paymentMethod: input.paymentMethod };
    });
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "We couldn't place your order. Please try again.",
    };
  }
}

// ---------------------------------------------------------------------------
// Seller-side views and fulfilment
// ---------------------------------------------------------------------------

export interface SellerSubOrderView {
  subOrderId: number;
  orderId: number;
  orderNumber: string;
  orderDate: string;
  buyerName: string;
  buyerEmail: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  address: OrderData["address"];
  status: SubOrderStatus;
  subtotalPaise: number;
  shippingFeePaise: number;
  commissionPaise: number;
  sellerEarningPaise: number;
  updatedAt: string;
  items: Array<{
    id: number;
    productId: number;
    productSlug: string;
    title: string;
    imageUrl: string;
    unitPricePaise: number;
    quantity: number;
    lineTotalPaise: number;
  }>;
}

export function listSellerSubOrders(sellerId: number): SellerSubOrderView[] {
  const rows = all<OrderRow>(
    `${ORDER_SELECT}
      WHERE o.id IN (SELECT order_id FROM sub_orders WHERE seller_id = ?)
      ORDER BY o.created_at DESC, o.id DESC`,
    sellerId,
  );
  const result: SellerSubOrderView[] = [];
  for (const row of rows) {
    const order = hydrateOrder(row);
    for (const subOrder of order.subOrders) {
      if (subOrder.sellerId !== sellerId) continue;
      result.push({
        subOrderId: subOrder.id,
        orderId: order.id,
        orderNumber: order.orderNumber,
        orderDate: order.createdAt,
        buyerName: order.buyerName,
        buyerEmail: order.buyerEmail,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        address: order.address,
        status: subOrder.status,
        subtotalPaise: subOrder.subtotalPaise,
        shippingFeePaise: subOrder.shippingFeePaise,
        commissionPaise: subOrder.commissionPaise,
        sellerEarningPaise: subOrder.sellerEarningPaise,
        updatedAt: subOrder.updatedAt,
        items: subOrder.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          productSlug: item.productSlug,
          title: item.titleSnapshot,
          imageUrl: item.imageSnapshot,
          unitPricePaise: item.unitPricePaise,
          quantity: item.quantity,
          lineTotalPaise: item.lineTotalPaise,
        })),
      });
    }
  }
  return result;
}

export type SubOrderActionResult = { ok: true; message: string } | { ok: false; error: string };

/** Advance or cancel one of the seller's own sub-orders. */
export function updateSubOrderStatus(
  sellerId: number,
  subOrderId: number,
  action: "advance" | "cancel",
): SubOrderActionResult {
  try {
    return transaction((): SubOrderActionResult => {
      const subOrder = get<{
        id: number;
        order_id: number;
        seller_id: number;
        status: SubOrderStatus;
        payment_method: PaymentMethod;
        order_payment_status: PaymentStatus;
      }>(
        `SELECT so.id, so.order_id, so.seller_id, so.status,
                o.payment_method, o.payment_status AS order_payment_status
           FROM sub_orders so JOIN orders o ON o.id = so.order_id
          WHERE so.id = ? AND so.seller_id = ?`,
        subOrderId,
        sellerId,
      );
      if (!subOrder) {
        return { ok: false, error: "That order could not be found in your shop." };
      }

      const now = new Date().toISOString();

      if (action === "cancel") {
        if (!["pending", "accepted", "packed"].includes(subOrder.status)) {
          return {
            ok: false,
            error: `An order that is already ${SUB_ORDER_STATUS_LABELS[subOrder.status].toLowerCase()} can't be cancelled.`,
          };
        }
        const items = all<{ productId: number; quantity: number }>(
          "SELECT product_id AS productId, quantity FROM order_items WHERE sub_order_id = ?",
          subOrderId,
        );
        for (const item of items) {
          run(
            "UPDATE products SET stock = stock + ?, updated_at = ? WHERE id = ?",
            item.quantity,
            now,
            item.productId,
          );
        }
        run(
          "UPDATE sub_orders SET status = 'cancelled', updated_at = ? WHERE id = ?",
          now,
          subOrderId,
        );
        return { ok: true, message: "Order cancelled and stock restored." };
      }

      const nextStatus = NEXT_SUB_ORDER_STATUS[subOrder.status];
      if (!nextStatus) {
        return {
          ok: false,
          error: `This order is already ${SUB_ORDER_STATUS_LABELS[subOrder.status].toLowerCase()}.`,
        };
      }
      run("UPDATE sub_orders SET status = ?, updated_at = ? WHERE id = ?", nextStatus, now, subOrderId);

      if (nextStatus === "delivered" && subOrder.payment_method === "cod" && subOrder.order_payment_status === "pending") {
        const unpaid = get<{ count: number }>(
          `SELECT COUNT(*) AS count FROM sub_orders
            WHERE order_id = ? AND status NOT IN ('delivered', 'cancelled')`,
          subOrder.order_id,
        );
        if (Number(unpaid?.count ?? 0) === 0) {
          run("UPDATE orders SET payment_status = 'paid' WHERE id = ?", subOrder.order_id);
        }
      }

      return {
        ok: true,
        message:
          nextStatus === "delivered"
            ? "Marked as delivered. The buyer can now leave a review."
            : `Order marked as ${SUB_ORDER_STATUS_LABELS[nextStatus].toLowerCase()}.`,
      };
    });
  } catch {
    return { ok: false, error: "We couldn't update this order. Please try again." };
  }
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

export type ReviewResult = { ok: true; message: string } | { ok: false; error: string };

export function addReview(input: {
  buyerId: number;
  orderItemId: number;
  rating: number;
  body: string;
}): ReviewResult {
  const rating = Math.trunc(input.rating);
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return { ok: false, error: "Please choose a rating from 1 to 5 stars." };
  }
  const body = input.body.trim();
  if (body.length < 3) {
    return { ok: false, error: "Please write a few words about the product." };
  }
  if (body.length > 1000) {
    return { ok: false, error: "Please keep your review under 1000 characters." };
  }

  try {
    return transaction((): ReviewResult => {
      const item = get<{
        id: number;
        productId: number;
        buyerId: number;
        status: SubOrderStatus;
      }>(
        `SELECT oi.id, oi.product_id AS productId, o.buyer_id AS buyerId, so.status
           FROM order_items oi
           JOIN sub_orders so ON so.id = oi.sub_order_id
           JOIN orders o ON o.id = so.order_id
          WHERE oi.id = ?`,
        input.orderItemId,
      );
      if (!item || item.buyerId !== input.buyerId) {
        return { ok: false, error: "We couldn't find that purchase in your orders." };
      }
      if (item.status !== "delivered") {
        return { ok: false, error: "You can review this item once it has been delivered." };
      }
      const existing = get<{ id: number }>(
        "SELECT id FROM reviews WHERE order_item_id = ?",
        input.orderItemId,
      );
      if (existing) {
        return { ok: false, error: "You've already reviewed this item." };
      }
      insertRow("reviews", {
        order_item_id: input.orderItemId,
        product_id: item.productId,
        buyer_id: input.buyerId,
        rating,
        body,
        created_at: new Date().toISOString(),
      });
      return { ok: true, message: "Thank you! Your review is now live." };
    });
  } catch {
    return { ok: false, error: "We couldn't save your review. Please try again." };
  }
}

export type { OrderDisplayStatus };
