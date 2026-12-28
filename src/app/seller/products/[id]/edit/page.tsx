import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ApprovalGate } from "@/components/approval-gate";
import { ProductStatusBadge } from "@/components/badges";
import { ProductForm } from "@/components/product-form";
import { requireSeller } from "@/lib/auth";
import { listCategories } from "@/lib/catalog";
import { getSellerProduct } from "@/lib/seller";

export const metadata: Metadata = { title: "Edit Product" };

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const user = await requireSeller();
  const seller = user.seller;
  if (seller.verificationStatus !== "approved") {
    return <ApprovalGate seller={seller} feature="Editing products" />;
  }

  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) notFound();

  const product = getSellerProduct(seller.id, productId);
  if (!product) notFound();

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
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <p className="eyebrow">Artisan Studio</p>
        <ProductStatusBadge status={product.status} />
      </div>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] break-words text-ink">
        Edit Product
      </h1>
      <p className="mt-2 max-w-2xl text-ink-soft">
        Changes go live immediately for approved pieces. Rejected pieces return to the admin review queue when
        you save.
      </p>

      <div className="mt-8">
        <ProductForm categories={categories} product={product} />
      </div>
    </div>
  );
}
