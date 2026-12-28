import type { Metadata } from "next";
import Link from "next/link";
import {
  BadgeCheck,
  CircleCheck,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Store,
  X,
} from "lucide-react";
import { Alert } from "@/components/alert";
import { Badge, SellerStatusBadge } from "@/components/badges";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { EmptyState } from "@/components/empty-state";
import { Photo } from "@/components/media";
import { SubmitButton } from "@/components/submit-button";
import { verifySellerAction } from "@/lib/actions/admin-actions";
import { listAdminSellers, type AdminSellerRow } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatINR, initials } from "@/lib/format";

export const metadata: Metadata = { title: "Artisan Verification" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function SellerReviewCard({ row }: { row: AdminSellerRow }) {
  const { seller } = row;
  const location = [seller.village, seller.district, seller.state].filter(Boolean).join(", ");
  const pending = seller.verificationStatus === "pending";

  return (
    <article className="card overflow-hidden">
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:p-6">
        <div className="h-24 w-24 shrink-0 overflow-hidden rounded-3xl bg-sand">
          {seller.photoUrl ? (
            <Photo
              src={seller.photoUrl}
              alt=""
              width={192}
              height={192}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <span
              aria-hidden="true"
              className="grid h-full w-full place-items-center bg-parchment font-display text-2xl font-semibold text-forest"
            >
              {initials(seller.shopName)}
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <SellerStatusBadge status={seller.verificationStatus} />
            <span className="text-xs text-muted">Applied {formatDate(seller.createdAt)}</span>
          </div>
          <h2 className="mt-2 font-display text-2xl leading-tight font-semibold break-words text-ink">
            {seller.shopName}
          </h2>
          <p className="mt-1 text-sm font-semibold text-terracotta">{seller.craftType}</p>
          <p className="mt-1.5 flex items-start gap-1.5 text-sm text-muted">
            <MapPin size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
            <span>{location || seller.state}</span>
          </p>

          <p className="mt-3 max-w-3xl text-sm leading-relaxed break-words whitespace-pre-line text-ink-soft">
            {seller.story}
          </p>

          <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-3.5 text-sm">
            <div className="flex items-center gap-2">
              <dt className="text-muted">Applicant</dt>
              <dd className="font-semibold text-ink">{row.userName}</dd>
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <dt className="sr-only">Email</dt>
              <Mail size={14} aria-hidden="true" className="shrink-0 text-muted" />
              <dd className="truncate text-ink-soft" translate="no">
                {row.userEmail}
              </dd>
            </div>
            <div className="flex items-center gap-2">
              <dt className="text-muted">Products</dt>
              <dd className="font-semibold text-ink tabular-nums">{row.productCount}</dd>
            </div>
            <div className="flex items-center gap-2">
              <dt className="text-muted">Sub-orders</dt>
              <dd className="font-semibold text-ink tabular-nums">{row.subOrderCount}</dd>
            </div>
            {!pending ? (
              <div className="flex items-center gap-2">
                <dt className="text-muted">Gross sales</dt>
                <dd className="font-semibold text-ink tabular-nums">{formatINR(row.grossSalesPaise)}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      </div>

      <footer className="flex flex-wrap items-center gap-2.5 border-t border-line bg-parchment/40 px-5 py-4 sm:px-6">
        {seller.verificationStatus !== "approved" ? (
          <form action={verifySellerAction}>
            <input type="hidden" name="sellerId" value={seller.id} />
            <input type="hidden" name="decision" value="approve" />
            <SubmitButton className="btn btn-forest" pendingLabel="Approving Shop…">
              <CircleCheck size={16} aria-hidden="true" />
              {pending ? "Approve Artisan" : "Approve After All"}
            </SubmitButton>
          </form>
        ) : null}

        {pending ? (
          <form action={verifySellerAction}>
            <input type="hidden" name="sellerId" value={seller.id} />
            <input type="hidden" name="decision" value="reject" />
            <ConfirmSubmit
              label="Reject Application"
              confirmLabel="Yes, reject application"
              cancelLabel="Keep pending"
              pendingLabel="Rejecting…"
              icon={<X size={15} aria-hidden="true" />}
            />
          </form>
        ) : null}

        {seller.verificationStatus === "approved" ? (
          <>
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-dark">
              <BadgeCheck size={16} aria-hidden="true" />
              Verified on {seller.verifiedAt ? formatDate(seller.verifiedAt) : "—"}
            </p>
            <Link href={`/artisans/${seller.slug}`} className="btn btn-soft btn-sm sm:ml-auto">
              <ExternalLink size={14} aria-hidden="true" />
              View Public Shop
            </Link>
          </>
        ) : null}
      </footer>
    </article>
  );
}

export default async function AdminSellersPage({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? params.notice : "";
  const error = typeof params.error === "string" ? params.error : "";

  const rows = listAdminSellers();
  const pending = rows.filter((row) => row.seller.verificationStatus === "pending");
  const approved = rows.filter((row) => row.seller.verificationStatus === "approved");
  const rejected = rows.filter((row) => row.seller.verificationStatus === "rejected");

  return (
    <div className="wrap py-10 lg:py-14">
      <p className="eyebrow">Admin Console</p>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-[-0.02em] text-ink">Artisan Verification</h1>
      <p className="mt-2 max-w-2xl text-ink-soft">
        Verify every shop before it goes live. Approved artisans can list products, receive sub-orders and appear
        in the public artisan directory.
      </p>

      <div className="mt-6 space-y-3">
        {notice ? <Alert tone="success">{notice}</Alert> : null}
        {error ? <Alert tone="error">{error}</Alert> : null}
      </div>

      <section className="mt-8" aria-labelledby="pending-heading">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-2xl bg-mustard-soft text-[#7a5310]">
            <Clock size={18} aria-hidden="true" />
          </span>
          <h2 id="pending-heading" className="font-display text-2xl font-semibold text-ink">
            Pending Applications
          </h2>
          <Badge tone="amber">{pending.length}</Badge>
        </div>
        {pending.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              icon={Store}
              title="No applications waiting"
              description="Every artisan application has been reviewed. New applications will appear here as soon as someone signs up as an artisan."
            />
          </div>
        ) : (
          <div className="mt-4 space-y-5">
            {pending.map((row) => (
              <SellerReviewCard key={row.seller.id} row={row} />
            ))}
          </div>
        )}
      </section>

      <section className="mt-12" aria-labelledby="approved-heading">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-2xl bg-forest-soft text-forest">
            <BadgeCheck size={18} aria-hidden="true" />
          </span>
          <h2 id="approved-heading" className="font-display text-2xl font-semibold text-ink">
            Verified Artisans
          </h2>
          <Badge tone="forest">{approved.length}</Badge>
        </div>
        {approved.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No verified artisans yet.</p>
        ) : (
          <div className="mt-4 space-y-4">
            {approved.map((row) => (
              <SellerReviewCard key={row.seller.id} row={row} />
            ))}
          </div>
        )}
      </section>

      {rejected.length > 0 ? (
        <section className="mt-12" aria-labelledby="rejected-heading">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-2xl bg-red-100 text-red-800">
              <X size={18} aria-hidden="true" />
            </span>
            <h2 id="rejected-heading" className="font-display text-2xl font-semibold text-ink">
              Rejected Applications
            </h2>
            <Badge tone="red">{rejected.length}</Badge>
          </div>
          <div className="mt-4 space-y-4">
            {rejected.map((row) => (
              <SellerReviewCard key={row.seller.id} row={row} />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
