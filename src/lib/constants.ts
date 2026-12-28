import type {
  OrderDisplayStatus,
  PaymentMethod,
  ProductStatus,
  SubOrderStatus,
  VerificationStatus,
} from "./types";

export const SITE = {
  name: "GramKala",
  tagline: "Handmade by rural women artisans, straight from their hands to your home.",
  description:
    "GramKala is a marketplace where rural women artisans sell handloom, pottery, jewellery, folk art, home decor and natural products directly to buyers.",
  demoNotice: "College PBL demo · Demo payments only — no real money is charged.",
};

/** Platform commission on each sub-order's item subtotal (10%). */
export const COMMISSION_RATE = 0.1;

/** Flat shipping fee per seller, in paise (₹49). */
export const FLAT_SHIPPING_PAISE = 4900;

/** A seller's shipping is free when their item subtotal reaches this amount (₹999). */
export const FREE_SHIPPING_THRESHOLD_PAISE = 99900;

export const LOW_STOCK_THRESHOLD = 5;

export const DEMO_PASSWORD = "demo1234";

export const DEMO_ACCOUNTS = [
  {
    role: "buyer" as const,
    label: "Buyer",
    name: "Kavya Sharma",
    email: "buyer@gramkala.test",
    description: "Shop, checkout and review delivered items",
  },
  {
    role: "seller" as const,
    label: "Artisan",
    name: "Lakshmi Mahapatra",
    email: "lakshmi@gramkala.test",
    description: "Manage Lakshmi Handloom products, orders and earnings",
  },
  {
    role: "seller" as const,
    label: "Artisan",
    name: "Meera Devi",
    email: "meera@gramkala.test",
    description: "Manage Meera's Clay Studio products and orders",
  },
  {
    role: "admin" as const,
    label: "Admin",
    name: "Ananya Rao",
    email: "admin@gramkala.test",
    description: "Verify artisans, moderate products and view all orders",
  },
  {
    role: "seller" as const,
    label: "Pending artisan",
    name: "Priya Rawat",
    email: "priya@gramkala.test",
    description: "See what a pending artisan application looks like",
  },
];

export const PRODUCT_STATUS_LABELS: Record<ProductStatus, string> = {
  pending: "Pending review",
  approved: "Live",
  rejected: "Rejected",
  archived: "Archived",
};

export const SELLER_STATUS_LABELS: Record<VerificationStatus, string> = {
  pending: "Pending verification",
  approved: "Verified artisan",
  rejected: "Application rejected",
};

export const SUB_ORDER_STATUS_LABELS: Record<SubOrderStatus, string> = {
  pending: "New order",
  accepted: "Accepted",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const ORDER_STATUS_LABELS: Record<OrderDisplayStatus, string> = {
  processing: "Processing",
  in_transit: "In transit",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: "Cash on Delivery",
  demo_upi: "Demo UPI",
};

/** Allowed next statuses for a sub-order, used by seller actions. */
export const NEXT_SUB_ORDER_STATUS: Partial<Record<SubOrderStatus, SubOrderStatus>> = {
  pending: "accepted",
  accepted: "packed",
  packed: "shipped",
  shipped: "delivered",
};

export const NEXT_STATUS_ACTION_LABEL: Partial<Record<SubOrderStatus, string>> = {
  pending: "Accept order",
  accepted: "Mark as packed",
  packed: "Mark as shipped",
  shipped: "Mark as delivered",
};

export const PRODUCT_SORTS = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
] as const;

export type ProductSort = (typeof PRODUCT_SORTS)[number]["value"];

export const SELLER_STATES = [
  "Andhra Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
];
