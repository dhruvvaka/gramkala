import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { Seller } from "@/lib/types";
import { SellerStatusBadge } from "./badges";

interface ApprovalGateProps {
  seller: Seller;
  /** Feature name used in the heading, e.g. "Products". */
  feature: string;
}

/** Shown to artisans whose shop has not been approved yet. */
export function ApprovalGate({ seller, feature }: ApprovalGateProps) {
  const pending = seller.verificationStatus === "pending";

  return (
    <div className="wrap py-12 lg:py-16">
      <div className="card mx-auto max-w-2xl p-7 text-center sm:p-10">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-mustard-soft text-terracotta">
          <LockKeyhole size={26} aria-hidden="true" />
        </span>
        <div className="mt-4 flex justify-center">
          <SellerStatusBadge status={seller.verificationStatus} />
        </div>
        <h1 className="mt-4 font-display text-3xl font-semibold text-ink">
          {pending ? `${feature} unlocks after verification` : "Your artisan application wasn’t approved"}
        </h1>
        <p className="mx-auto mt-3 max-w-lg leading-relaxed text-muted">
          {pending
            ? "Our admin team is reviewing your application. As soon as your shop is verified, you can manage products, receive orders and track earnings here."
            : "You can’t use the seller tools right now. If you think this is a mistake, contact the GramKala admin team."}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/seller" className="btn btn-primary">
            Back to Dashboard
          </Link>
          <Link href="/" className="btn btn-soft">
            Go to Storefront
          </Link>
        </div>
        <p className="mt-5 text-xs text-muted">
          {seller.shopName} · submitted {formatDate(seller.createdAt)}
        </p>
      </div>
    </div>
  );
}
