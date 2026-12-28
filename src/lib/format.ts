import {
  COMMISSION_RATE,
  FLAT_SHIPPING_PAISE,
  FREE_SHIPPING_THRESHOLD_PAISE,
} from "./constants";
import type { OrderDisplayStatus, SubOrderStatus } from "./types";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Format integer paise as Indian rupees, e.g. 349000 → "₹3,490". */
export function formatINR(paise: number): string {
  return inrFormatter.format(Math.round(paise / 100));
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 70)
    .replace(/^-|-$/g, "");
}

/** Flat ₹49 shipping per seller; free once that seller's item subtotal reaches ₹999. */
export function calcShippingPaise(sellerSubtotalPaise: number): number {
  if (sellerSubtotalPaise <= 0) return 0;
  return sellerSubtotalPaise >= FREE_SHIPPING_THRESHOLD_PAISE ? 0 : FLAT_SHIPPING_PAISE;
}

/** 10% commission on the item subtotal, rounded to the nearest paise. */
export function calcCommissionPaise(subtotalPaise: number): number {
  return Math.round(subtotalPaise * COMMISSION_RATE);
}

export function displayOrderStatus(statuses: SubOrderStatus[]): OrderDisplayStatus {
  if (statuses.length === 0) return "processing";
  if (statuses.every((s) => s === "cancelled")) return "cancelled";
  if (statuses.every((s) => s === "delivered" || s === "cancelled")) {
    return statuses.some((s) => s === "delivered") ? "delivered" : "cancelled";
  }
  if (statuses.some((s) => s === "shipped" || s === "delivered")) return "in_transit";
  return "processing";
}

/** "Kavya Sharma" → "Kavya S." for public reviews. */
export function maskBuyerName(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function percentOff(pricePaise: number, mrpPaise: number | null): number | null {
  if (!mrpPaise || mrpPaise <= pricePaise) return null;
  return Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100);
}

export function readingTime(text: string): string {
  const words = text.trim().split(/\s+/).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
}
