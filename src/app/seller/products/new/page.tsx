import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ApprovalGate } from "@/components/approval-gate";
import { ProductForm } from "@/components/product-form";
import { requireSeller } from "@/lib/auth";
import { listCategories } from "@/lib/catalog";

export const metadata: Metadata = { title: "Add Product" };

export default async function NewProductPage() {
  const user = await requireSeller();
  const seller = user.seller;
  if (seller.verificationStatus !== "approved") {
    return <ApprovalGate seller={seller} feature="Adding products" />;
  }

  const categories = listCategories().map((category) => ({
    id: category.id,
    name: category.name,
    emoji: category.emoji,
  }));

  return (
    <div className="wrap-narrow py-10 lg:py-14">
      <Link
        href="/seller/products"
        className="inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-ink-soft transition-colors duration-150 hover:text-terracotta"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to My Products
      </Link>
      <p className="eyebrow mt-6">Artisan Studio</p>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">Add a New Product</h1>
      <p className="mt-2 max-w-2xl text-ink-soft">
        Share clear photos and honest details so buyers know exactly what they’re welcoming home.
      </p>

      <div className="mt-8">
        <ProductForm categories={categories} />
      </div>
    </div>
  );
}
