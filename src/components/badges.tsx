import type { ReactNode } from "react";
import {
  ORDER_STATUS_LABELS,
  PRODUCT_STATUS_LABELS,
  SELLER_STATUS_LABELS,
  SUB_ORDER_STATUS_LABELS,
} from "@/lib/constants";
import type {
  OrderDisplayStatus,
  ProductStatus,
  SubOrderStatus,
  VerificationStatus,
} from "@/lib/types";

type Tone = "neutral" | "forest" | "amber" | "terracotta" | "red" | "ink";

const TONE_CLASSES: Record<Tone, string> = {
  neutral: "bg-sand text-ink-soft",
  forest: "bg-forest-soft text-forest-dark",
  amber: "bg-mustard-soft text-[#7a5310]",
  terracotta: "bg-terracotta-soft text-terracotta-dark",
  red: "bg-red-100 text-red-800",
  ink: "bg-ink text-cream",
};

export function Badge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

const PRODUCT_TONES: Record<ProductStatus, Tone> = {
  pending: "amber",
  approved: "forest",
  rejected: "red",
  archived: "neutral",
};

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return <Badge tone={PRODUCT_TONES[status]}>{PRODUCT_STATUS_LABELS[status]}</Badge>;
}

const SELLER_TONES: Record<VerificationStatus, Tone> = {
  pending: "amber",
  approved: "forest",
  rejected: "red",
};

export function SellerStatusBadge({ status }: { status: VerificationStatus }) {
  return <Badge tone={SELLER_TONES[status]}>{SELLER_STATUS_LABELS[status]}</Badge>;
}

const SUB_ORDER_TONES: Record<SubOrderStatus, Tone> = {
  pending: "amber",
  accepted: "terracotta",
  packed: "terracotta",
  shipped: "ink",
  delivered: "forest",
  cancelled: "neutral",
};

export function SubOrderStatusBadge({ status }: { status: SubOrderStatus }) {
  return <Badge tone={SUB_ORDER_TONES[status]}>{SUB_ORDER_STATUS_LABELS[status]}</Badge>;
}

const ORDER_TONES: Record<OrderDisplayStatus, Tone> = {
  processing: "amber",
  in_transit: "terracotta",
  delivered: "forest",
  cancelled: "neutral",
};

export function OrderStatusBadge({ status }: { status: OrderDisplayStatus }) {
  return <Badge tone={ORDER_TONES[status]}>{ORDER_STATUS_LABELS[status]}</Badge>;
}
