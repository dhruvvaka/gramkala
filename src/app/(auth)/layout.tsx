import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Quote } from "lucide-react";
import { Brand } from "@/components/brand";
import { Photo } from "@/components/media";
import { SITE } from "@/lib/constants";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <aside className="band-forest on-dark relative hidden overflow-hidden p-10 text-cream lg:flex lg:flex-col lg:justify-between xl:p-14">
        <Photo
          src="/images/artisans/a-spinning.jpg"
          alt=""
          width={1000}
          height={1250}
          className="absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-forest via-forest/85 to-forest/45"
        />
        <div className="relative">
          <Brand tone="light" />
        </div>

        <div className="relative max-w-md">
          <Quote size={34} aria-hidden="true" className="text-mustard" />
          <blockquote className="mt-4 font-display text-3xl leading-snug font-semibold text-cream xl:text-[2.35rem]">
            “Every saree and stole carries the rhythm of our looms and the colours of western Odisha.”
          </blockquote>
          <p className="mt-5 text-sm font-semibold text-cream">Lakshmi Mahapatra</p>
          <p className="text-sm text-cream/75">Lakshmi Handloom · Patnagarh, Odisha</p>
        </div>

        <p className="relative text-xs leading-relaxed text-cream/65">
          {SITE.demoNotice}
        </p>
      </aside>

      <main id="main" tabIndex={-1} className="flex flex-col px-5 py-6 sm:px-8 lg:px-12 xl:px-20">
        <div className="flex items-center justify-between gap-4 lg:justify-end">
          <div className="lg:hidden">
            <Brand />
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full text-sm font-semibold text-ink-soft transition-colors duration-150 hover:text-terracotta"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Shop
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-8 sm:py-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
