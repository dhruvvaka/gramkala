import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { ApprovalGate } from "@/components/approval-gate";
import { ShopForm } from "@/components/shop-form";
import { requireSeller } from "@/lib/auth";

export const metadata: Metadata = { title: "Shop Profile" };

export default async function SellerShopPage() {
  const user = await requireSeller();
  const seller = user.seller;
  if (seller.verificationStatus !== "approved") {
    return <ApprovalGate seller={seller} feature="Shop profile editing" />;
  }

  return (
    <div className="wrap-narrow py-10 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Artisan Studio</p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">Shop Profile</h1>
          <p className="mt-2 max-w-xl text-ink-soft">
            This is the story buyers read on your public shop page and on every product you sell.
          </p>
        </div>
        <Link href={`/artisans/${seller.slug}`} className="btn btn-soft btn-sm">
          <ExternalLink size={15} aria-hidden="true" />
          View Public Shop
        </Link>
      </div>

      <div className="mt-8">
        <ShopForm seller={seller} />
      </div>
    </div>
  );
}
